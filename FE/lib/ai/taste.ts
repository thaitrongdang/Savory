import { zodResponseFormat } from 'openai/helpers/zod';
import type { BilingualTasteProfile, Locale, TasteProfile } from './types';
import { TasteSummaryOutputSchema } from './schemas';
import {
  EMBEDDING_DIMENSIONS,
  buildRecipeEmbeddingText,
  deterministicFallbackEmbedding,
  embedTexts,
  getOpenAIClient,
  l2Normalize,
} from './embed';
import { normalizeVietnameseText } from './normalize';
import { findRecipeInMemory, tryGetAdminClient } from './rag';

export interface TasteStateHookResult {
  tasteProfile: BilingualTasteProfile | null;
  tasteEmbedding: number[] | null;
  /** Bị chặn cứng hoàn toàn (người dùng nhấn "Không hợp khẩu vị" hoặc ghi rõ ghét / không thích món này). */
  blockedRecipeIds: Set<string>;
  /** Chỉ giảm điểm nhẹ tạm thời (người dùng chấm 1-3 sao góp ý nêm nếm như "mặn quá", "chua quá", "hơi cay"). */
  penalizedRecipeIds: Set<string>;
}

export interface RatingRecord {
  user_id: string;
  recipe_id: string;
  stars: number;
  comment?: string;
  created_at: string;
}

interface StoredTasteRecord {
  profile: BilingualTasteProfile;
  embedding: number[] | null;
  blockedRecipeIds: Set<string>;
  penalizedRecipeIds: Set<string>;
}

const IN_MEMORY_RATINGS = new Map<string, RatingRecord[]>();
const IN_MEMORY_TASTE = new Map<string, StoredTasteRecord>();

const EXPLICIT_DISH_REJECT_REGEX =
  /món giống|không hợp khẩu vị|không hợp vị|không thích|ko thích|k thích|ghét|ngán|chán món|dở quá|tệ quá|khó ăn|không ăn được|ko ăn được|bỏ món|loại món|đừng gợi ý|không muốn ăn|hate|dislike|don't like|do not like|never again|remove this/i;

/**
 * Phân loại ý định phản hồi đánh giá sao thấp (<= 3 sao):
 * - `'reject_dish'`: Người dùng ghi rõ không thích / ghét món này hoặc chọn chip "Không hợp khẩu vị" -> loại hẳn món.
 * - `'adjust_taste'`: Người dùng chỉ nhận xét khẩu vị / cách nấu ("mặn quá", "chua quá", "hơi cay", "nhiều dầu mỡ"...)
 *   hoặc chấm sao thấp không kèm từ chối món -> giữ món hợp lệ (chỉ cooldown nhẹ) và cập nhật hồ sơ khẩu vị AI!
 */
export function classifyLowRatingIntent(
  stars: number,
  comment?: string,
): 'reject_dish' | 'adjust_taste' | 'liked_or_neutral' {
  if (stars >= 4) return 'liked_or_neutral';
  if (comment && EXPLICIT_DISH_REJECT_REGEX.test(comment)) {
    return 'reject_dish';
  }
  return 'adjust_taste';
}

export function recordRatingInMemory(
  userId: string,
  recipeId: string,
  stars: number,
  comment?: string,
): void {
  const resolved = findRecipeInMemory(recipeId)?.id ?? recipeId;
  const clamped = Math.min(5, Math.max(1, Math.round(stars)));
  const list = IN_MEMORY_RATINGS.get(userId) ?? [];
  const filtered = list.filter((r) => r.recipe_id !== resolved);
  filtered.push({
    user_id: userId,
    recipe_id: resolved,
    stars: clamped,
    comment: comment?.trim() || undefined,
    created_at: new Date().toISOString(),
  });
  IN_MEMORY_RATINGS.set(userId, filtered);
}

const COMMENT_DISLIKE_PATTERNS: {
  regex: RegExp;
  vi: string;
  en: string;
}[] = [
  { regex: /dầu mỡ|nhiều dầu|ngấy|béo|oily|greasy|fatty/i, vi: 'nhiều dầu mỡ', en: 'oily/greasy dishes' },
  { regex: /cay|nóng|spicy|hot/i, vi: 'đồ cay', en: 'spicy dishes' },
  { regex: /mặn|đậm|salty/i, vi: 'vị quá mặn', en: 'overly salty flavors' },
  { regex: /chua|gắt|sour|acidic|tangy/i, vi: 'vị quá chua', en: 'overly sour flavors' },
  { regex: /ngọt|đường|sweet/i, vi: 'vị ngọt gắt', en: 'sweet seasoning' },
  { regex: /khô|cứng|dry|tough/i, vi: 'món khô cứng', en: 'dry textures' },
  { regex: /nhạt|bland/i, vi: 'món quá nhạt', en: 'bland seasoning' },
  { regex: /lâu|cầu kỳ|slow|complex/i, vi: 'nấu cầu kỳ tốn thời gian', en: 'time-consuming prep' },
];

function extractHeuristicTasteSummary(ratings: RatingRecord[]) {
  const likedVi = new Set<string>();
  const likedEn = new Set<string>();
  const dislikedVi = new Set<string>();
  const dislikedEn = new Set<string>();

  const likedDishNamesVi: string[] = [];
  const likedDishNamesEn: string[] = [];

  for (const r of ratings) {
    const rec = findRecipeInMemory(r.recipe_id);
    if (r.stars >= 4 && rec) {
      likedDishNamesVi.push(rec.name_vi ?? rec.name);
      likedDishNamesEn.push(rec.name_en ?? rec.name);
      if (rec.cuisine_subregion) {
        likedVi.add(rec.cuisine_subregion.toLowerCase());
        likedEn.add(rec.cuisine_subregion);
      }
      for (const tag of rec.diet_tags ?? []) {
        if (tag !== 'none') {
          likedVi.add(tag.replace(/_/g, ' '));
          likedEn.add(tag.replace(/_/g, ' '));
        }
      }
    }

    const intent = classifyLowRatingIntent(r.stars, r.comment);
    if (intent === 'reject_dish' && rec) {
      dislikedVi.add((rec.name_vi ?? rec.name).toLowerCase());
      dislikedEn.add((rec.name_en ?? rec.name).toLowerCase());
    }

    if (r.stars <= 3 && r.comment) {
      let matchedPattern = false;
      for (const pat of COMMENT_DISLIKE_PATTERNS) {
        if (pat.regex.test(r.comment)) {
          dislikedVi.add(pat.vi);
          dislikedEn.add(pat.en);
          matchedPattern = true;
        }
      }
      if (!matchedPattern && intent !== 'reject_dish') {
        const cleaned = normalizeVietnameseText(r.comment)
          .replace(/^lý do:\s*/i, '')
          .slice(0, 40);
        if (cleaned) {
          dislikedVi.add(cleaned);
          dislikedEn.add(r.comment.trim().slice(0, 40));
        }
      }
    }
  }

  const lArrVi = Array.from(likedVi).slice(0, 5);
  const lArrEn = Array.from(likedEn).slice(0, 5);
  const dArrVi = Array.from(dislikedVi).slice(0, 5);
  const dArrEn = Array.from(dislikedEn).slice(0, 5);

  const likePartVi =
    likedDishNamesVi.length > 0
      ? `Bạn yêu thích các món như ${likedDishNamesVi.slice(0, 2).join(', ')}`
      : 'AI đang ghi nhận khẩu vị thực tế của bạn';
  const dislikePartVi =
    dArrVi.length > 0 ? `; ưu tiên điều chỉnh tránh ${dArrVi.slice(0, 3).join(', ')}.` : '.';

  const likePartEn =
    likedDishNamesEn.length > 0
      ? `You enjoy dishes like ${likedDishNamesEn.slice(0, 2).join(', ')}`
      : 'Savory AI is learning your personal palate';
  const dislikePartEn =
    dArrEn.length > 0 ? `; adjusting seasoning & choices to avoid ${dArrEn.slice(0, 3).join(', ')}.` : '.';

  return {
    summary_vi: `${likePartVi}${dislikePartVi}`,
    summary_en: `${likePartEn}${dislikePartEn}`,
    liked_tags_vi: lArrVi,
    liked_tags_en: lArrEn,
    disliked_tags_vi: dArrVi,
    disliked_tags_en: dArrEn,
  };
}

async function fetchUserRatings(userId: string): Promise<RatingRecord[]> {
  const mem = IN_MEMORY_RATINGS.get(userId) ?? [];
  const admin = tryGetAdminClient();
  if (!admin) return mem;

  try {
    const { data, error } = await admin
      .from('ratings')
      .select('user_id, recipe_id, stars, comment, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      const merged = new Map<string, RatingRecord>();
      for (const r of mem) merged.set(r.recipe_id, r);
      for (const row of data) {
        merged.set(String(row.recipe_id), {
          user_id: String(row.user_id),
          recipe_id: String(row.recipe_id),
          stars: Number(row.stars ?? 3),
          comment: row.comment ? String(row.comment) : undefined,
          created_at: String(row.created_at ?? new Date().toISOString()),
        });
      }
      return Array.from(merged.values());
    }
  } catch {
    // Giữ in-memory ratings nếu DB chưa sẵn sàng
  }
  return mem;
}

function partitionLowRatingSets(ratings: RatingRecord[]): {
  blockedRecipeIds: Set<string>;
  penalizedRecipeIds: Set<string>;
} {
  const blockedRecipeIds = new Set<string>();
  const penalizedRecipeIds = new Set<string>();

  for (const r of ratings) {
    if (r.stars >= 4) {
      blockedRecipeIds.delete(r.recipe_id);
      penalizedRecipeIds.delete(r.recipe_id);
      continue;
    }
    const intent = classifyLowRatingIntent(r.stars, r.comment);
    if (intent === 'reject_dish') {
      blockedRecipeIds.add(r.recipe_id);
      penalizedRecipeIds.delete(r.recipe_id);
    } else if (r.stars <= 3) {
      penalizedRecipeIds.add(r.recipe_id);
    }
  }

  return { blockedRecipeIds, penalizedRecipeIds };
}

export async function updateTasteProfile(userId: string): Promise<void> {
  const ratings = await fetchUserRatings(userId);
  if (ratings.length === 0) return;

  const { blockedRecipeIds, penalizedRecipeIds } = partitionLowRatingSets(ratings);

  // Rocchio Positive Centroid chỉ tính từ món >= 4 sao (chống triệt để vector 0 gây lỗi NaN!)
  const likedRatings = ratings.filter((r) => r.stars >= 4);
  let likedCentroid: number[] | null = null;

  if (likedRatings.length > 0) {
    const likedRecipes = likedRatings
      .map((r) => ({ weight: r.stars - 3, rec: findRecipeInMemory(r.recipe_id) }))
      .filter((x): x is { weight: number; rec: NonNullable<typeof x.rec> } => Boolean(x.rec));

    if (likedRecipes.length > 0) {
      const texts = likedRecipes.map((x) => buildRecipeEmbeddingText(x.rec));
      const vecs = getOpenAIClient()
        ? await embedTexts(texts)
        : texts.map(deterministicFallbackEmbedding);

      const sumVec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
      let totalWeight = 0;

      for (let i = 0; i < vecs.length; i++) {
        const w = likedRecipes[i].weight;
        totalWeight += w;
        for (let d = 0; d < EMBEDDING_DIMENSIONS; d++) {
          sumVec[d] += vecs[i][d] * w;
        }
      }

      if (totalWeight > 0) {
        likedCentroid = l2Normalize(sumVec.map((v) => v / totalWeight));
      }
    }
  }

  let synthesized = extractHeuristicTasteSummary(ratings);
  const client = getOpenAIClient();

  if (client) {
    try {
      const ratingPayload = ratings.map((r) => {
        const rec = findRecipeInMemory(r.recipe_id);
        return {
          dish_vi: rec?.name_vi ?? rec?.name ?? r.recipe_id,
          dish_en: rec?.name_en ?? r.recipe_id,
          stars: r.stars,
          intent: classifyLowRatingIntent(r.stars, r.comment),
          comment: r.comment ?? null,
        };
      });

      const completion = await client.chat.completions.parse(
        {
          model: 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'Summarize the user food taste profile in both Vietnamese and English (1-2 concise sentences) based on their 1-5 star dish ratings and feedback comments. Note: when intent="adjust_taste" (e.g., "too salty", "too sour", "too spicy"), reflect their seasoning preference rather than claiming they hate the dish itself; when intent="reject_dish", note that they dislike that dish style. Extract short liked_tags and disliked_tags in both languages.',
            },
            { role: 'user', content: JSON.stringify(ratingPayload) },
          ],
          response_format: zodResponseFormat(TasteSummaryOutputSchema, 'savory_taste_profile'),
        },
        { signal: AbortSignal.timeout(8000) },
      );

      if (completion.choices[0]?.message?.parsed) {
        synthesized = completion.choices[0].message.parsed;
      }
    } catch {
      // Giữ kết quả heuristic nếu OpenAI timeout
    }
  }

  const profile: BilingualTasteProfile = {
    summary: synthesized.summary_vi,
    summary_vi: synthesized.summary_vi,
    summary_en: synthesized.summary_en,
    liked_tags: synthesized.liked_tags_vi,
    liked_tags_vi: synthesized.liked_tags_vi,
    liked_tags_en: synthesized.liked_tags_en,
    disliked_tags: synthesized.disliked_tags_vi,
    disliked_tags_vi: synthesized.disliked_tags_vi,
    disliked_tags_en: synthesized.disliked_tags_en,
  };

  IN_MEMORY_TASTE.set(userId, {
    profile,
    embedding: likedCentroid,
    blockedRecipeIds,
    penalizedRecipeIds,
  });

  const admin = tryGetAdminClient();
  if (admin) {
    try {
      await admin.from('taste_profiles').upsert(
        {
          user_id: userId,
          summary: profile.summary_vi,
          liked_tags: profile.liked_tags_vi,
          disliked_tags: profile.disliked_tags_vi,
          embedding: likedCentroid,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );
      await admin
        .from('taste_profiles')
        .update({
          summary_en: profile.summary_en,
          liked_tags_en: profile.liked_tags_en,
          disliked_tags_en: profile.disliked_tags_en,
        })
        .eq('user_id', userId);
    } catch {
      // An toàn nếu chưa migrate cột phụ
    }
  }
}

export async function loadUserTasteState(userId: string): Promise<TasteStateHookResult> {
  const mem = IN_MEMORY_TASTE.get(userId);
  if (mem) {
    return {
      tasteProfile: mem.profile,
      tasteEmbedding: mem.embedding,
      blockedRecipeIds: mem.blockedRecipeIds,
      penalizedRecipeIds: mem.penalizedRecipeIds,
    };
  }

  const admin = tryGetAdminClient();
  if (admin) {
    try {
      const [{ data: tp }, ratings] = await Promise.all([
        admin.from('taste_profiles').select('*').eq('user_id', userId).maybeSingle(),
        fetchUserRatings(userId),
      ]);

      const { blockedRecipeIds, penalizedRecipeIds } = partitionLowRatingSets(ratings);

      if (tp) {
        const rec = tp as Record<string, unknown>;
        const summaryVi = String(rec.summary ?? '');
        const summaryEn = String(rec.summary_en ?? summaryVi);
        const likedVi = Array.isArray(rec.liked_tags) ? rec.liked_tags.map(String) : [];
        const likedEn = Array.isArray(rec.liked_tags_en) ? rec.liked_tags_en.map(String) : likedVi;
        const dislikedVi = Array.isArray(rec.disliked_tags) ? rec.disliked_tags.map(String) : [];
        const dislikedEn = Array.isArray(rec.disliked_tags_en)
          ? rec.disliked_tags_en.map(String)
          : dislikedVi;

        const profile: BilingualTasteProfile = {
          summary: summaryVi,
          summary_vi: summaryVi,
          summary_en: summaryEn,
          liked_tags: likedVi,
          liked_tags_vi: likedVi,
          liked_tags_en: likedEn,
          disliked_tags: dislikedVi,
          disliked_tags_vi: dislikedVi,
          disliked_tags_en: dislikedEn,
        };
        const rawEmb = Array.isArray(rec.embedding) ? (rec.embedding as number[]) : null;
        return {
          tasteProfile: profile,
          tasteEmbedding: rawEmb ? l2Normalize(rawEmb) : null,
          blockedRecipeIds,
          penalizedRecipeIds,
        };
      }

      return {
        tasteProfile: null,
        tasteEmbedding: null,
        blockedRecipeIds,
        penalizedRecipeIds,
      };
    } catch {
      // Fallback default
    }
  }

  return {
    tasteProfile: null,
    tasteEmbedding: null,
    blockedRecipeIds: new Set(),
    penalizedRecipeIds: new Set(),
  };
}

export async function getTasteProfile(
  userId: string,
  locale: Locale = 'vi',
): Promise<TasteProfile & BilingualTasteProfile & { ratings_map: Record<string, number> }> {
  const [state, ratings] = await Promise.all([
    loadUserTasteState(userId),
    fetchUserRatings(userId),
  ]);
  const ratings_map: Record<string, number> = {};
  for (const r of ratings) {
    ratings_map[r.recipe_id] = r.stars;
  }

  if (!state.tasteProfile) {
    const emptyVi =
      'Savory chưa đủ lượt chấm sao để hiểu khẩu vị của bạn. Hãy chấm vài món nhé!';
    const emptyEn =
      'Not enough dish ratings yet — rate a few meals so Savory can learn your personal taste!';
    return {
      summary: locale === 'en' ? emptyEn : emptyVi,
      summary_vi: emptyVi,
      summary_en: emptyEn,
      liked_tags: [],
      liked_tags_vi: [],
      liked_tags_en: [],
      disliked_tags: [],
      disliked_tags_vi: [],
      disliked_tags_en: [],
      ratings_map,
    };
  }

  const tp = state.tasteProfile;
  return {
    ...tp,
    summary: locale === 'en' ? (tp.summary_en ?? tp.summary) : (tp.summary_vi ?? tp.summary),
    liked_tags:
      locale === 'en'
        ? (tp.liked_tags_en ?? tp.liked_tags)
        : (tp.liked_tags_vi ?? tp.liked_tags),
    disliked_tags:
      locale === 'en'
        ? (tp.disliked_tags_en ?? tp.disliked_tags)
        : (tp.disliked_tags_vi ?? tp.disliked_tags),
    ratings_map,
  };
}
