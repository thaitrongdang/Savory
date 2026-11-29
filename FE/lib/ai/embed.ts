import OpenAI from 'openai';
import type { BilingualRecipe } from './types';
import { toAsciiSearchKey } from './normalize';

export const EMBEDDING_DIMENSIONS = 1536;
export const EMBEDDING_MODEL = 'text-embedding-3-small';

const EMBEDDING_CACHE = new Map<string, number[]>();

let openaiClient: OpenAI | null = null;
let cachedApiKey: string | undefined;

export function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!openaiClient || cachedApiKey !== apiKey) {
    openaiClient = new OpenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return openaiClient;
}

/**
 * Tạo chuỗi văn bản song ngữ giàu ngữ nghĩa cho một công thức để nhúng vector 1536 chiều.
 */
export function buildRecipeEmbeddingText(recipe: BilingualRecipe): string {
  const ingText = recipe.ingredients
    .map((i) => `${i.name_vi ?? i.name} (${i.name_en ?? ''})`)
    .join(', ');
  const tags = [...(recipe.diet_tags ?? []), recipe.cuisine ?? '', recipe.cuisine_subregion ?? '']
    .filter(Boolean)
    .join(', ');
  const stepSummary = recipe.steps
    .map((s) => s.text_vi ?? s.text)
    .join(' ')
    .slice(0, 320);

  return `${recipe.name_vi ?? recipe.name} | ${recipe.name_en ?? ''} | Ẩm thực: ${tags} | Nguyên liệu: ${ingText} | Cách nấu: ${stepSummary}`;
}

/**
 * Chuẩn hóa vector về độ dài đơn vị L2 = 1.
 * Nếu vector rỗng hoặc toàn số 0 (norm ~ 0), trả về null tuyệt đối KHÔNG trả về NaN!
 */
export function l2Normalize(vec: number[]): number[] | null {
  if (!vec || vec.length === 0) return null;
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const val = vec[i];
    if (!Number.isFinite(val)) return null;
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq);
  if (norm < 1e-12) return null;
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(
  a: number[] | null | undefined,
  b: number[] | null | undefined,
): number {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom < 1e-12 || !Number.isFinite(denom)) return 0;
  return dot / denom;
}

/**
 * Feature Hashing 1536 chiều xác định (deterministic) dùng khi chạy local/test chưa cấu hình OPENAI_API_KEY.
 */
export function deterministicFallbackEmbedding(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const tokens = toAsciiSearchKey(text).split(' ').filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const features = [token];
    if (i + 1 < tokens.length) {
      features.push(`${token}_${tokens[i + 1]}`);
    }
    for (const feat of features) {
      let h1 = 2166136261;
      let h2 = 16777619;
      for (let c = 0; c < feat.length; c++) {
        const code = feat.charCodeAt(c);
        h1 ^= code;
        h1 = Math.imul(h1, 16777619);
        h2 ^= code;
        h2 = Math.imul(h2, 2166136261);
      }
      const idx = Math.abs(h1) % EMBEDDING_DIMENSIONS;
      const sign = (h2 & 1) === 0 ? 1 : -1;
      vec[idx] += sign;
    }
  }
  return l2Normalize(vec) ?? new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const client = getOpenAIClient();
  if (!client) {
    return texts.map((t) => deterministicFallbackEmbedding(t));
  }

  const results: number[][] = new Array(texts.length);
  const uncachedIndices: number[] = [];
  const uncachedInputs: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const key = texts[i].trim();
    const hit = EMBEDDING_CACHE.get(key);
    if (hit) {
      results[i] = hit;
    } else {
      uncachedIndices.push(i);
      uncachedInputs.push(key);
    }
  }

  const BATCH_SIZE = 100;
  for (let start = 0; start < uncachedInputs.length; start += BATCH_SIZE) {
    const chunk = uncachedInputs.slice(start, start + BATCH_SIZE);
    const resp = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: chunk,
    });
    for (let j = 0; j < resp.data.length; j++) {
      const emb = l2Normalize(resp.data[j].embedding) ?? resp.data[j].embedding;
      const origIdx = uncachedIndices[start + j];
      results[origIdx] = emb;
      EMBEDDING_CACHE.set(chunk[j], emb);
    }
  }

  return results;
}

export async function embedSingle(text: string): Promise<number[]> {
  const [vec] = await embedTexts([text]);
  return vec;
}
