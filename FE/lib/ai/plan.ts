import { randomUUID } from 'node:crypto';
import { zodResponseFormat } from 'openai/helpers/zod';
import type { StorePriceRow } from '@/lib/payments/prices';
import type {
  BilingualPlanMeal,
  BilingualRecipe,
  BilingualTasteProfile,
  BilingualWeeklyPlan,
  Day,
  Locale,
  MealType,
  ProfileWithLocale,
  WeeklyPlan,
} from './types';
import { LLMPlanSelectionSchema, type LLMPlanSelection } from './schemas';
import { getCatalogIngredient } from './dietary-catalog';
import { ensureDietaryTermsCompiled } from './dietary-compiler';
import { getOpenAIClient } from './embed';
import { expandDietaryExclusions, isRecipeSafeForExclusions } from './normalize';
import { consolidateWeeklyBasket, getActiveStorePriceRows } from './cost';
import {
  findRecipeInMemory,
  retrieveCandidatesForSlot,
  type RankedCandidate,
} from './rag';
import { loadUserTasteState, type TasteStateHookResult } from './taste';
import { searchWebRecipesForSlot } from './websearch';

export type { TasteStateHookResult };

type TasteStateProvider = (userId: string) => Promise<TasteStateHookResult>;

let registeredTasteProvider: TasteStateProvider | null = null;

export function registerTasteStateProvider(provider: TasteStateProvider): void {
  registeredTasteProvider = provider;
}

/** Các giai đoạn thật của quá trình lên thực đơn, báo về màn chờ theo thời gian thực. */
export type PlanStepId = 'guard' | 'retrieve' | 'ai' | 'budget' | 'save';
export interface PlanProgressEvent {
  step: PlanStepId;
  status: 'start' | 'done';
}

export interface GeneratePlanOptions {
  mockLlmSelector?: (
    candidatesBySlot: Record<MealType, BilingualRecipe[]>,
  ) => Promise<LLMPlanSelection>;
  skipWebSearch?: boolean;
  /** Gọi khi mỗi giai đoạn bắt đầu / xong (route stream gửi thẳng xuống trình duyệt). */
  onProgress?: (event: PlanProgressEvent) => void;
}

const PROTEIN_CATEGORIES = new Set([
  'thit_heo',
  'thit_bo',
  'ga_vit',
  'ca',
  'hai_san',
  'trung',
  'dau_hu',
]);

function getPrimaryProteinKey(recipe: BilingualRecipe): string | null {
  for (const ing of recipe.ingredients) {
    const cat = ing.ingredient_id ? getCatalogIngredient(ing.ingredient_id) : undefined;
    if (cat && PROTEIN_CATEGORIES.has(cat.category)) {
      return cat.slug;
    }
  }
  return null;
}

/**
 * Thứ Hai của tuần hiện tại theo giờ Việt Nam (UTC+7), dạng 'YYYY-MM-DD'.
 * Không dùng giờ máy chủ: trên Vercel (UTC) hay máy local (UTC+7) bản cũ lệch 1 ngày quanh nửa đêm,
 * ví dụ 01h sáng Thứ Hai giờ VN ra Chủ nhật, nên plan và sổ cái ví bị gán sai tuần.
 */
function getMondayDateString(now = new Date()): string {
  const vn = new Date(now.getTime() + 7 * 3600_000);
  const dow = vn.getUTCDay(); // 0 = Chủ nhật
  vn.setUTCDate(vn.getUTCDate() + (dow === 0 ? -6 : 1 - dow));
  return vn.toISOString().slice(0, 10);
}

function computeEffectiveServings(profile: ProfileWithLocale): number {
  if (profile.adults !== undefined || profile.kids !== undefined) {
    const calc = (profile.adults ?? 1) + (profile.kids ?? 0) * 0.5;
    if (calc >= 0.5) return calc;
  }
  return Math.max(1, profile.household_size || 2);
}

function getFreshIngredientKeys(recipe: BilingualRecipe): string[] {
  return recipe.ingredients
    .filter((i) => {
      const cat = i.ingredient_id ? getCatalogIngredient(i.ingredient_id) : undefined;
      return !cat?.is_basic_pantry;
    })
    .map((i) => i.ingredient_id ?? i.name_vi ?? i.name)
    .filter((k) => Boolean(k));
}

/** Vùng miền lưu bằng tiếng Việt trong kho món; câu lý do tiếng Anh cần tên tiếng Anh. */
const SUBREGION_EN: Record<string, string> = {
  'Miền Bắc': 'Northern Vietnamese',
  'Miền Trung': 'Central Vietnamese',
  'Miền Nam': 'Southern Vietnamese',
  'Tây Nguyên': 'Central Highlands',
};

function buildAutoReasonBilingual(
  recipe: BilingualRecipe,
  sharedIngNamesVi: string[],
  sharedIngNamesEn: string[],
): { vi: string; en: string } {
  if (sharedIngNamesVi.length > 0) {
    return {
      vi: `Tận dụng chéo ${sharedIngNamesVi.slice(0, 2).join(', ')} chung giỏ hàng tuần giúp tối ưu chi phí và không thừa thực phẩm.`,
      en: `Cross-utilizes ${sharedIngNamesEn.slice(0, 2).join(', ')} across your weekly basket for zero waste and lower cost.`,
    };
  }
  if ((recipe.diet_tags ?? []).includes('high_protein')) {
    return {
      vi: `Cung cấp ${recipe.macros.protein_g}g đạm chất lượng cao trong ${recipe.cook_time_min} phút chế biến gọn nhẹ.`,
      en: `Delivers ${recipe.macros.protein_g}g lean protein in a quick ${recipe.cook_time_min}-minute prep.`,
    };
  }
  return {
    vi: `Đa dạng khẩu vị ${recipe.cuisine_subregion ?? 'cơm nhà'} (${recipe.macros.kcal} kcal), hợp bếp sẵn có và vừa ngân sách tuần.`,
    en: `Balanced ${recipe.macros.kcal} kcal ${SUBREGION_EN[recipe.cuisine_subregion ?? ''] ?? recipe.cuisine_subregion ?? 'home-style'} dish tailored to your kitchen and budget.`,
  };
}

function selectMealsDeterministically(
  days: Day[],
  slots: MealType[],
  candidatesBySlot: Record<MealType, RankedCandidate[]>,
  budgetVnd: number,
  servings: number,
  enableJitter = true,
): LLMPlanSelection {
  const totalMealsCount = days.length * slots.length;
  const targetPerMealCost = (budgetVnd * 0.85) / Math.max(1, totalMealsCount);

  const globalUsedCounts = new Map<string, number>();
  const proteinCounts = new Map<string, number>();
  const activeIngredients = new Set<string>();
  let lastProteinKey: string | null = null;
  const selectedMeals: LLMPlanSelection['meals'] = [];

  for (const day of days) {
    for (const slot of slots) {
      const pool = candidatesBySlot[slot];
      const maxRepeat =
        slot === 'breakfast'
          ? pool.length >= 10
            ? 2
            : 3
          : pool.length >= 14
            ? 1
            : 2;

      let bestCand = pool[0]?.recipe;
      let bestCompositeScore = -Infinity;

      for (const item of pool) {
        const rec = item.recipe;
        const count = globalUsedCounts.get(rec.id) ?? 0;
        const repeatPenalty =
          count >= maxRepeat ? -8.0 : count === 1 ? -1.4 : 0;

        const protKey = getPrimaryProteinKey(rec);
        let proteinDelta = 0;
        if (protKey) {
          const pCount = proteinCounts.get(protKey) ?? 0;
          if (protKey === lastProteinKey) {
            proteinDelta -= 0.55; // Tránh 2 bữa liên tiếp trùng nguồn đạm chính
          } else if (pCount === 1) {
            proteinDelta += 0.18; // Dùng trọn khay thịt/cá ở 1 món hoàn toàn khác cách ngày
          } else if (pCount >= 3) {
            proteinDelta -= 0.45 * (pCount - 2); // Xoay vòng đa dạng đạm xuyên tuần
          }
        }

        const ingKeys = getFreshIngredientKeys(rec);
        let overlapCount = 0;
        for (const k of ingKeys) {
          if (activeIngredients.has(k)) overlapCount++;
        }

        const estMealCost = (rec.est_cost_per_serving_vnd ?? 20000) * servings;
        const costPenalty =
          estMealCost > targetPerMealCost
            ? -((estMealCost - targetPerMealCost) / Math.max(10000, targetPerMealCost)) * 0.55
            : 0.12;

        const jitter = enableJitter ? (Math.random() - 0.5) * 0.14 : 0;
        const composite =
          item.score +
          Math.min(0.4, overlapCount * 0.18) +
          proteinDelta +
          costPenalty +
          repeatPenalty +
          jitter;

        if (composite > bestCompositeScore) {
          bestCompositeScore = composite;
          bestCand = rec;
        }
      }

      if (bestCand) {
        const sharedVi: string[] = [];
        const sharedEn: string[] = [];
        for (const ing of bestCand.ingredients) {
          const k = ing.ingredient_id ?? ing.name;
          if (activeIngredients.has(k)) {
            sharedVi.push((ing.name_vi ?? ing.name).toLowerCase());
            sharedEn.push((ing.name_en ?? ing.name).toLowerCase());
          }
        }
        for (const k of getFreshIngredientKeys(bestCand)) {
          activeIngredients.add(k);
        }
        globalUsedCounts.set(bestCand.id, (globalUsedCounts.get(bestCand.id) ?? 0) + 1);
        const chosenProt = getPrimaryProteinKey(bestCand);
        if (chosenProt) {
          proteinCounts.set(chosenProt, (proteinCounts.get(chosenProt) ?? 0) + 1);
          lastProteinKey = chosenProt;
        }

        const reasons = buildAutoReasonBilingual(bestCand, sharedVi, sharedEn);
        selectedMeals.push({
          day,
          meal: slot,
          recipe_id: bestCand.id,
          reason_vi: reasons.vi,
          reason_en: reasons.en,
        });
      }
    }
  }

  return {
    meals: selectedMeals,
    summary_vi: `Thực đơn ${days.length} ngày đa dạng món ngon đúng khẩu vị, gộp chéo nguyên liệu tươi tại Co.op & GO! để tiết kiệm tối đa.`,
    summary_en: `Your ${days.length}-day varied meal plan cross-utilizes fresh Co.op & GO! ingredients for zero boredom and maximum savings.`,
  };
}

function buildStratifiedTopCandidates(pool: RankedCandidate[], maxItems: number): RankedCandidate[] {
  if (pool.length <= maxItems) return pool;
  // Phân tầng theo nguồn đạm chính + nhiễu nhẹ trong dải điểm cao để mỗi lần "Tạo lại" đều tươi mới
  const jittered = pool.slice(0, Math.min(pool.length, maxItems * 2)).map((c) => ({
    cand: c,
    noisyScore: c.score + (Math.random() - 0.5) * 0.12,
    prot: getPrimaryProteinKey(c.recipe) ?? 'plant',
  }));
  jittered.sort((a, b) => b.noisyScore - a.noisyScore);

  const perProtCount = new Map<string, number>();
  const picked: RankedCandidate[] = [];
  const overflow: RankedCandidate[] = [];

  for (const item of jittered) {
    const cnt = perProtCount.get(item.prot) ?? 0;
    if (cnt < 5 && picked.length < maxItems) {
      picked.push(item.cand);
      perProtCount.set(item.prot, cnt + 1);
    } else {
      overflow.push(item.cand);
    }
  }
  for (const extra of overflow) {
    if (picked.length >= maxItems) break;
    picked.push(extra);
  }
  return picked;
}

async function selectMealsWithOpenAI(
  profile: ProfileWithLocale,
  days: Day[],
  slots: MealType[],
  candidatesBySlot: Record<MealType, RankedCandidate[]>,
  budgetVnd: number,
  servings: number,
  taste?: BilingualTasteProfile | null,
): Promise<LLMPlanSelection | null> {
  const client = getOpenAIClient();
  if (!client) return null;

  const formatSlotCandidates = (slot: MealType) =>
    buildStratifiedTopCandidates(candidatesBySlot[slot], 32).map((c) => ({
      id: c.recipe.id,
      vi: c.recipe.name_vi ?? c.recipe.name,
      en: c.recipe.name_en ?? c.recipe.name,
      subregion: c.recipe.cuisine_subregion ?? null,
      kcal: c.recipe.macros.kcal,
      cost_for_household: Math.round((c.recipe.est_cost_per_serving_vnd ?? 20000) * servings),
      ings: c.recipe.ingredients
        .slice(0, 4)
        .map((i) => i.name_vi ?? i.name)
        .join(','),
    }));

  const systemPrompt = [
    'You are Savory AI, an expert Vietnamese & international meal-planning and grocery budget optimizer.',
    'Select exactly 1 valid UUID recipe_id from the provided candidates for each requested (day, meal) slot.',
    'CRITICAL RULES:',
    '1. ONLY output exact UUID recipe_id values from the provided candidate list for that meal slot.',
    '2. ZERO BOREDOM: NEVER repeat any lunch or dinner recipe_id across the week (every lunch and dinner MUST be a distinct dish), and rotate primary proteins (chicken, pork, beef, fish, shrimp, eggs, tofu, mushrooms) so consecutive meals never use the same protein.',
    '3. CROSS-UTILIZE INGREDIENTS SMARTLY: Pair different dishes across the week that share fresh vegetables or finish a protein pack across 2 non-consecutive days so Co.op and GO! packs have minimal waste.',
    `4. Keep the sum of cost_for_household under ${Math.round(budgetVnd * 0.85)} VND so rounded supermarket packs fit strictly inside the ${budgetVnd} VND weekly budget.`,
    '5. Write concise, appetizing 1-sentence reason_vi (Vietnamese) and reason_en (English) for each meal, plus summary_vi and summary_en.',
  ].join('\n');

  const userPayload = {
    days,
    meals: slots,
    servings,
    budget_vnd: budgetVnd,
    diet: profile.diet,
    cuisines: profile.cuisines ?? [],
    subregions: profile.cuisine_subregions ?? [],
    goal: profile.goal,
    pantry_items: profile.pantry_items ?? [],
    taste_summary: taste?.summary ?? null,
    taste_disliked_tags: taste?.disliked_tags ?? [],
    candidates: Object.fromEntries(slots.map((s) => [s, formatSlotCandidates(s)])),
  };

  try {
    const completion = await client.chat.completions.parse(
      {
        model: 'gpt-4o-mini',
        temperature: 0.55,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(userPayload) },
        ],
        response_format: zodResponseFormat(LLMPlanSelectionSchema, 'savory_weekly_plan'),
      },
      { signal: AbortSignal.timeout(14000) },
    );

    return completion.choices[0]?.message?.parsed ?? null;
  } catch {
    return null;
  }
}

function verifyAndRepairSelection(
  rawSelection: LLMPlanSelection,
  days: Day[],
  slots: MealType[],
  candidatesBySlot: Record<MealType, RankedCandidate[]>,
  profile: ProfileWithLocale,
  budgetVnd: number,
  servings: number,
  locale: Locale,
  storeRows: StorePriceRow[],
  blockedRecipeIds: Set<string>,
): BilingualWeeklyPlan {
  const exclusions = expandDietaryExclusions(profile.allergies ?? [], profile.dislikes ?? []);
  const pantryItems = profile.pantry_items ?? [];

  const validSlotMap: Record<MealType, Map<string, BilingualRecipe>> = {
    breakfast: new Map(candidatesBySlot.breakfast.map((c) => [c.recipe.id, c.recipe])),
    lunch: new Map(candidatesBySlot.lunch.map((c) => [c.recipe.id, c.recipe])),
    dinner: new Map(candidatesBySlot.dinner.map((c) => [c.recipe.id, c.recipe])),
  };

  const rawLookup = new Map<string, LLMPlanSelection['meals'][number]>();
  for (const item of rawSelection.meals) {
    rawLookup.set(`${item.day}:${item.meal}`, item);
  }

  const globalUsedCounts = new Map<string, number>();
  const workingMeals: {
    day: Day;
    meal: MealType;
    recipe: BilingualRecipe;
    reason_vi: string;
    reason_en: string;
  }[] = [];

  for (const day of days) {
    for (const slot of slots) {
      const candidatePool = candidatesBySlot[slot];
      if (candidatePool.length === 0) {
        throw new Error(
          locale === 'en'
            ? `No safe recipes found for ${slot} matching your strict filters.`
            : `Không tìm thấy món phù hợp cho bữa ${slot} với bộ lọc hiện tại.`,
        );
      }

      const maxRepeat =
        slot === 'breakfast'
          ? candidatePool.length >= 10
            ? 2
            : 3
          : candidatePool.length >= 14
            ? 1
            : 2;

      const proposed = rawLookup.get(`${day}:${slot}`);
      let chosen: BilingualRecipe | undefined = proposed
        ? validSlotMap[slot].get(proposed.recipe_id)
        : undefined;

      const prevProt =
        workingMeals.length > 0
          ? getPrimaryProteinKey(workingMeals[workingMeals.length - 1].recipe)
          : null;

      if (
        !chosen ||
        blockedRecipeIds.has(chosen.id) ||
        !isRecipeSafeForExclusions(chosen, exclusions).safe ||
        (globalUsedCounts.get(chosen.id) ?? 0) >= maxRepeat
      ) {
        chosen =
          candidatePool.find(
            (c) =>
              !blockedRecipeIds.has(c.recipe.id) &&
              (globalUsedCounts.get(c.recipe.id) ?? 0) < maxRepeat &&
              getPrimaryProteinKey(c.recipe) !== prevProt &&
              isRecipeSafeForExclusions(c.recipe, exclusions).safe,
          )?.recipe ??
          candidatePool.find(
            (c) =>
              !blockedRecipeIds.has(c.recipe.id) &&
              (globalUsedCounts.get(c.recipe.id) ?? 0) < maxRepeat &&
              isRecipeSafeForExclusions(c.recipe, exclusions).safe,
          )?.recipe ??
          candidatePool[0].recipe;
      }

      globalUsedCounts.set(chosen.id, (globalUsedCounts.get(chosen.id) ?? 0) + 1);
      const fallbackReasons = buildAutoReasonBilingual(chosen, [], []);

      workingMeals.push({
        day,
        meal: slot,
        recipe: chosen,
        reason_vi: proposed?.reason_vi || fallbackReasons.vi,
        reason_en: proposed?.reason_en || fallbackReasons.en,
      });
    }
  }

  const evalCheapestBasket = (list: typeof workingMeals) =>
    consolidateWeeklyBasket(
      list.map((m) => ({ recipe_id: m.recipe.id, servings })),
      pantryItems,
      undefined,
      locale,
      undefined,
      storeRows,
    );

  let currentBasket = evalCheapestBasket(workingMeals);

  // Giữ toàn bộ ứng viên an toàn (sắp xếp theo giá tăng dần nhưng vẫn giữ đầy đủ độ đa dạng món)
  const buildBudgetPool = (slot: MealType) =>
    [...candidatesBySlot[slot]]
      .filter((c) => !blockedRecipeIds.has(c.recipe.id))
      .sort(
        (a, b) =>
          (a.recipe.est_cost_per_serving_vnd ?? 0) - (b.recipe.est_cost_per_serving_vnd ?? 0) ||
          b.score - a.score,
      )
      .map((c) => c.recipe);

  const budgetFriendlyPool: Record<MealType, BilingualRecipe[]> = {
    breakfast: buildBudgetPool('breakfast'),
    lunch: buildBudgetPool('lunch'),
    dinner: buildBudgetPool('dinner'),
  };

  // Bảo vệ nguyên liệu nền & gia vị dùng chung cả tuần khỏi bị cấm trong bước Pack-Elimination
  const protectedStapleNames = new Set([
    'Gạo Jasmine',
    'Trứng gà',
    'Đậu hũ trắng',
    'Đậu hũ non',
    'Muối biển',
    'Muối ăn',
    'Đường tinh luyện',
    'Nước mắm',
    'Nước tương',
    'Dầu ăn',
    'Dầu Olive',
    'Tỏi',
    'Hành tím',
    'Hành lá',
    'Gừng',
    'Tiêu đen',
    'Hạt nêm',
  ]);
  const bannedExpensiveIngIds = new Set<string>();
  let allowBudgetPairShare = false;
  let guardIter = 0;

  while (currentBasket.total_vnd > budgetVnd && guardIter < 32) {
    guardIter++;
    let bestTotalAfterSwap = currentBasket.total_vnd;
    let bestSwapIdx = -1;
    let bestReplacement: BilingualRecipe | null = null;

    for (let i = 0; i < workingMeals.length; i++) {
      const slot = workingMeals[i].meal;
      const oldRec = workingMeals[i].recipe;
      const pool = budgetFriendlyPool[slot];
      // Ưu tiên tuyệt đối không lặp (maxRepeat=1); chỉ khi ngân sách quá chặt mới cho phép gộp gói tối đa 2 lần/tuần!
      const maxRepeat = allowBudgetPairShare
        ? slot === 'breakfast'
          ? 3
          : 2
        : slot === 'breakfast'
          ? pool.length >= 10
            ? 2
            : 3
          : pool.length >= 14
            ? 1
            : 2;

      // Chỉ duyệt tối đa 16 ứng viên rẻ nhất chưa vượt trần lặp để giữ tốc độ < 150ms
      let checked = 0;
      for (const candRec of pool) {
        if (candRec.id === oldRec.id) continue;
        if (
          candRec.ingredients.some((ing) =>
            bannedExpensiveIngIds.has(ing.ingredient_id ?? ing.name),
          )
        ) {
          continue;
        }
        const countInRest = workingMeals.filter(
          (m, idx) => idx !== i && m.recipe.id === candRec.id,
        ).length;
        if (countInRest >= maxRepeat) continue;

        checked++;
        if (checked > 16) break;

        const trialMeals = workingMeals.map((m, idx) =>
          idx === i ? { recipe_id: candRec.id, servings } : { recipe_id: m.recipe.id, servings },
        );
        const trialBasket = consolidateWeeklyBasket(
          trialMeals,
          pantryItems,
          undefined,
          locale,
          undefined,
          storeRows,
        );

        if (trialBasket.total_vnd < bestTotalAfterSwap) {
          bestTotalAfterSwap = trialBasket.total_vnd;
          bestSwapIdx = i;
          bestReplacement = candRec;
        }
      }
    }

    const minMeaningfulSaving = Math.min(12000, currentBasket.total_vnd - budgetVnd);
    if (
      bestSwapIdx >= 0 &&
      bestReplacement &&
      currentBasket.total_vnd - bestTotalAfterSwap >= minMeaningfulSaving
    ) {
      const newReasons = buildAutoReasonBilingual(bestReplacement, [], []);
      workingMeals[bestSwapIdx] = {
        ...workingMeals[bestSwapIdx],
        recipe: bestReplacement,
        reason_vi: newReasons.vi,
        reason_en: newReasons.en,
      };
      currentBasket = evalCheapestBasket(workingMeals);
      continue;
    }

    if (!allowBudgetPairShare) {
      allowBudgetPairShare = true;
      continue;
    }

    // PACK-ELIMINATION: Loại bỏ khay sản phẩm đắt nhất nhưng VẪN BẮT BUỘC giữ giới hạn chống lặp món!
    const removablePack = currentBasket.items.find(
      (item) =>
        !item.in_pantry &&
        !bannedExpensiveIngIds.has(item.ingredient_id) &&
        !protectedStapleNames.has(item.name),
    );

    if (!removablePack) break;
    bannedExpensiveIngIds.add(removablePack.ingredient_id);

    let replacedAny = false;
    for (let i = 0; i < workingMeals.length; i++) {
      const usesTargetPack = workingMeals[i].recipe.ingredients.some(
        (ing) =>
          (ing.ingredient_id ?? '') === removablePack.ingredient_id ||
          ing.name === removablePack.name,
      );
      if (!usesTargetPack) continue;

      const slot = workingMeals[i].meal;
      const pool = budgetFriendlyPool[slot];
      const maxRepeat =
        slot === 'breakfast' ? (pool.length >= 10 ? 2 : 3) : pool.length >= 14 ? 1 : 2;

      const alt =
        pool.find((cand) => {
          if (
            cand.ingredients.some((ing) =>
              bannedExpensiveIngIds.has(ing.ingredient_id ?? ing.name),
            )
          ) {
            return false;
          }
          const countInRest = workingMeals.filter(
            (m, idx) => idx !== i && m.recipe.id === cand.id,
          ).length;
          return countInRest < maxRepeat;
        }) ??
        pool.find((cand) => {
          if (
            cand.ingredients.some((ing) =>
              bannedExpensiveIngIds.has(ing.ingredient_id ?? ing.name),
            )
          ) {
            return false;
          }
          const countInRest = workingMeals.filter(
            (m, idx) => idx !== i && m.recipe.id === cand.id,
          ).length;
          return countInRest < 2;
        });

      if (alt) {
        const newReasons = buildAutoReasonBilingual(alt, [], []);
        workingMeals[i] = {
          ...workingMeals[i],
          recipe: alt,
          reason_vi: newReasons.vi,
          reason_en: newReasons.en,
        };
        replacedAny = true;
      }
    }

    if (!replacedAny) break;
    currentBasket = evalCheapestBasket(workingMeals);
  }

  // GIAI ĐOẠN 2 — ĐÚNG NGÂN SÁCH QUAN TRỌNG HƠN ĐA DẠNG.
  // Vòng trên giữ món gần như không lặp nên với ngân sách eo hẹp vẫn có thể dừng khi giỏ còn vượt trần.
  // Lặp lại món đã có trong tuần là cách rẻ nhất (dùng chung gói nguyên liệu đã mua), nên ở đây nới giới hạn
  // lặp (trưa/tối tối đa 4 lần, sáng tối đa 7 lần) và đổi tham lam từng bữa cho tới khi vừa ngân sách.
  // Mỗi vòng chỉ thử các món đã có cùng bữa + 12 món rẻ nhất của bữa đó để giữ thời gian chạy ngắn.
  type WorkingMeal = (typeof workingMeals)[number];
  const withReasons = (m: WorkingMeal, recipe: BilingualRecipe): WorkingMeal => {
    const r = buildAutoReasonBilingual(recipe, [], []);
    return { ...m, recipe, reason_vi: r.vi, reason_en: r.en };
  };
  const strictBudgetGreedy = (start: WorkingMeal[]) => {
    const meals = [...start];
    let basket = evalCheapestBasket(meals);
    let iter = 0;
    while (basket.total_vnd > budgetVnd && iter < 40) {
      iter++;
      let bestTotal = basket.total_vnd;
      let bestIdx = -1;
      let bestRec: BilingualRecipe | null = null;

      for (let i = 0; i < meals.length; i++) {
        const slot = meals[i].meal;
        const oldRec = meals[i].recipe;
        const strictMaxRepeat = slot === 'breakfast' ? 7 : 4;
        const seen = new Set<string>();
        const cands: BilingualRecipe[] = [];
        for (const rec of [
          ...meals.filter((m) => m.meal === slot).map((m) => m.recipe),
          ...budgetFriendlyPool[slot].slice(0, 12),
        ]) {
          if (rec.id === oldRec.id || seen.has(rec.id)) continue;
          seen.add(rec.id);
          cands.push(rec);
        }

        for (const candRec of cands) {
          const countInRest = meals.filter((m, idx) => idx !== i && m.recipe.id === candRec.id).length;
          if (countInRest >= strictMaxRepeat) continue;
          const trialBasket = consolidateWeeklyBasket(
            meals.map((m, idx) =>
              idx === i ? { recipe_id: candRec.id, servings } : { recipe_id: m.recipe.id, servings },
            ),
            pantryItems,
            undefined,
            locale,
            undefined,
            storeRows,
          );
          if (trialBasket.total_vnd < bestTotal) {
            bestTotal = trialBasket.total_vnd;
            bestIdx = i;
            bestRec = candRec;
          }
        }
      }

      if (bestIdx < 0 || !bestRec) break; // không còn cách đổi nào rẻ hơn từ điểm xuất phát này
      meals[bestIdx] = withReasons(meals[bestIdx], bestRec);
      basket = evalCheapestBasket(meals);
    }
    return { meals, basket, iter };
  };

  if (currentBasket.total_vnd > budgetVnd) {
    let best = strictBudgetGreedy(workingMeals);
    guardIter += best.iter;
    // Vẫn vượt: điểm xuất phát (do AI chọn) có quá nhiều món đắt nên vòng đổi từng món bị kẹt.
    // Dựng lại tuần từ k món rẻ nhất mỗi bữa (xoay vòng), thử k giảm dần (đa dạng trước), rồi tối ưu tiếp.
    for (const k of [4, 3, 2]) {
      if (best.basket.total_vnd <= budgetVnd) break;
      const usedPerSlot: Record<MealType, number> = { breakfast: 0, lunch: 0, dinner: 0 };
      const rebuilt = workingMeals.map((m) => {
        const pool = budgetFriendlyPool[m.meal];
        if (pool.length === 0) return m;
        const rec = pool[usedPerSlot[m.meal]++ % Math.min(k, pool.length)];
        return rec.id === m.recipe.id ? m : withReasons(m, rec);
      });
      const attempt = strictBudgetGreedy(rebuilt);
      guardIter += attempt.iter + 1;
      if (attempt.basket.total_vnd < best.basket.total_vnd) best = attempt;
    }
    workingMeals.splice(0, workingMeals.length, ...best.meals);
    currentBasket = best.basket;
  }

  // Phân bổ chính xác từng đồng từ currentBasket.total_vnd xuống từng bữa ăn
  // để sum(meals.est_cost_vnd) == plan.est_cost_vnd == cart.total_vnd (0đ sai số!)
  const rawWeights = workingMeals.map((m) =>
    Math.max(1000, (m.recipe.est_cost_per_serving_vnd ?? 15000) * servings),
  );
  const weightSum = rawWeights.reduce((a, b) => a + b, 0) || 1;
  let runningAllocated = 0;

  const finalMeals: BilingualPlanMeal[] = workingMeals.map((m, idx) => {
    let mealCost: number;
    if (idx === workingMeals.length - 1) {
      mealCost = Math.max(0, currentBasket.total_vnd - runningAllocated);
    } else {
      mealCost =
        Math.round(((currentBasket.total_vnd * rawWeights[idx]) / weightSum) / 1000) * 1000;
      if (runningAllocated + mealCost > currentBasket.total_vnd) {
        mealCost = Math.max(0, currentBasket.total_vnd - runningAllocated);
      }
      runningAllocated += mealCost;
    }

    const nameVi = m.recipe.name_vi ?? m.recipe.name;
    const nameEn = m.recipe.name_en ?? m.recipe.name;

    return {
      day: m.day,
      meal: m.meal,
      recipe_id: m.recipe.id,
      recipe_name: locale === 'en' ? nameEn : nameVi,
      recipe_name_vi: nameVi,
      recipe_name_en: nameEn,
      servings,
      est_cost_vnd: mealCost,
      kcal_per_serving: m.recipe.macros.kcal,
      reason: locale === 'en' ? m.reason_en : m.reason_vi,
      reason_vi: m.reason_vi,
      reason_en: m.reason_en,
    };
  });

  const savedVnd = Math.max(0, budgetVnd - currentBasket.total_vnd);
  const overVnd = currentBasket.total_vnd - budgetVnd;
  // Ngân sách thấp hơn mức tối thiểu: nói thẳng thay vì im lặng trả plan vượt trần.
  const summaryVi =
    overVnd > 0
      ? `Ngân sách ${budgetVnd.toLocaleString('vi-VN')}đ thấp hơn mức tối thiểu cho ${finalMeals.length} bữa × ${servings} khẩu phần. Thực đơn rẻ nhất Savory tìm được là ${currentBasket.total_vnd.toLocaleString('vi-VN')}đ (vượt ${overVnd.toLocaleString('vi-VN')}đ) — hãy tăng ngân sách hoặc bớt số bữa tự nấu.`
      : guardIter > 0 || !rawSelection.summary_vi
      ? `Thực đơn ${days.length} ngày cho ${servings} khẩu phần gộp chéo nguyên liệu (${currentBasket.utilization_pct}% tận dụng), tổng giỏ hàng ${currentBasket.total_vnd.toLocaleString('vi-VN')}đ (tiết kiệm ${savedVnd.toLocaleString('vi-VN')}đ).`
      : rawSelection.summary_vi;
  const summaryEn =
    overVnd > 0
      ? `A ${budgetVnd.toLocaleString('en-US')} VND budget is below the minimum for ${finalMeals.length} meals × ${servings} servings. The cheapest plan Savory found costs ${currentBasket.total_vnd.toLocaleString('en-US')} VND (${overVnd.toLocaleString('en-US')} VND over) — raise the budget or cook fewer meals at home.`
      : guardIter > 0 || !rawSelection.summary_en
      ? `${days.length}-day plan for ${servings} servings with ${currentBasket.utilization_pct}% ingredient utilization; basket total ${currentBasket.total_vnd.toLocaleString('en-US')} VND (saving ${savedVnd.toLocaleString('en-US')} VND).`
      : rawSelection.summary_en;

  return {
    plan_id: randomUUID(),
    week_start: getMondayDateString(),
    budget_vnd: budgetVnd,
    est_cost_vnd: currentBasket.total_vnd,
    utilization_pct: currentBasket.utilization_pct,
    meals: finalMeals,
    summary: locale === 'en' ? summaryEn : summaryVi,
    summary_vi: summaryVi,
    summary_en: summaryEn,
  };
}

export async function generateWeeklyPlan(
  userId: string,
  profile: ProfileWithLocale,
  budgetVnd?: number,
  locale?: Locale,
  options?: GeneratePlanOptions,
): Promise<BilingualWeeklyPlan> {
  const effectiveLocale: Locale = locale ?? profile.locale ?? 'vi';
  const effectiveBudget = Math.max(100000, budgetVnd ?? profile.weekly_budget_vnd ?? 600000);
  const servings = computeEffectiveServings(profile);
  const days: Day[] =
    profile.days && profile.days.length > 0
      ? ([...profile.days].sort((a, b) => a - b) as Day[])
      : [1, 2, 3, 4, 5, 6, 7];
  const slots: MealType[] =
    profile.meals && profile.meals.length > 0
      ? profile.meals
      : ['breakfast', 'lunch', 'dinner'];

  const progress = options?.onProgress ?? (() => {});
  progress({ step: 'guard', status: 'start' });
  const [tasteState, storeRows] = await Promise.all([
    registeredTasteProvider
      ? registeredTasteProvider(userId)
      : loadUserTasteState(userId),
    getActiveStorePriceRows(),
    ensureDietaryTermsCompiled([...(profile.allergies ?? []), ...(profile.dislikes ?? [])]),
  ]);

  progress({ step: 'guard', status: 'done' });

  progress({ step: 'retrieve', status: 'start' });
  const uniqueSlots = Array.from(new Set(slots));
  const retrievedEntries = await Promise.all(
    uniqueSlots.map(async (slot) => {
      let ranked = await retrieveCandidatesForSlot(profile, slot, {
        tasteProfile: tasteState.tasteProfile,
        tasteEmbedding: tasteState.tasteEmbedding,
        blockedRecipeIds: tasteState.blockedRecipeIds,
        penalizedRecipeIds: tasteState.penalizedRecipeIds,
        limit: 90,
      });

      if (ranked.length < 8 && !options?.skipWebSearch) {
        const webAdded = await searchWebRecipesForSlot(profile, slot, 2);
        if (webAdded.length > 0) {
          ranked = await retrieveCandidatesForSlot(profile, slot, {
            tasteProfile: tasteState.tasteProfile,
            tasteEmbedding: tasteState.tasteEmbedding,
            blockedRecipeIds: tasteState.blockedRecipeIds,
            penalizedRecipeIds: tasteState.penalizedRecipeIds,
            limit: 90,
          });
        }
      }
      return [slot, ranked] as const;
    }),
  );

  const candidatesBySlot: Record<MealType, RankedCandidate[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
  };
  for (const [slot, ranked] of retrievedEntries) {
    candidatesBySlot[slot] = ranked;
  }

  progress({ step: 'retrieve', status: 'done' });

  progress({ step: 'ai', status: 'start' });
  let rawSelection: LLMPlanSelection | null = null;
  if (options?.mockLlmSelector) {
    rawSelection = await options.mockLlmSelector({
      breakfast: candidatesBySlot.breakfast.map((c) => c.recipe),
      lunch: candidatesBySlot.lunch.map((c) => c.recipe),
      dinner: candidatesBySlot.dinner.map((c) => c.recipe),
    });
  } else {
    rawSelection = await selectMealsWithOpenAI(
      profile,
      days,
      slots,
      candidatesBySlot,
      effectiveBudget,
      servings,
      tasteState.tasteProfile,
    );
  }

  if (!rawSelection) {
    rawSelection = selectMealsDeterministically(
      days,
      slots,
      candidatesBySlot,
      effectiveBudget,
      servings,
      !options?.mockLlmSelector,
    );
  }

  progress({ step: 'ai', status: 'done' });

  progress({ step: 'budget', status: 'start' });
  const verified = verifyAndRepairSelection(
    rawSelection,
    days,
    slots,
    candidatesBySlot,
    profile,
    effectiveBudget,
    servings,
    effectiveLocale,
    storeRows,
    tasteState.blockedRecipeIds,
  );
  progress({ step: 'budget', status: 'done' });
  return verified;
}

export async function swapMeal(
  plan: WeeklyPlan,
  day: number,
  meal: string,
  profile: ProfileWithLocale,
  locale?: Locale,
): Promise<BilingualWeeklyPlan> {
  const effectiveLocale: Locale = locale ?? profile.locale ?? 'vi';
  const slot = meal as MealType;
  const servings = computeEffectiveServings(profile);
  const pantryItems = profile.pantry_items ?? [];

  const targetIdx = plan.meals.findIndex((m) => m.day === day && m.meal === slot);
  if (targetIdx === -1) return plan as WeeklyPlan & BilingualWeeklyPlan;

  const oldMeal = plan.meals[targetIdx];
  await ensureDietaryTermsCompiled([...(profile.allergies ?? []), ...(profile.dislikes ?? [])]);

  const [candidates, storeRows] = await Promise.all([
    retrieveCandidatesForSlot(profile, slot, { limit: 45 }),
    getActiveStorePriceRows(),
  ]);

  const otherMeals = plan.meals.filter((_, idx) => idx !== targetIdx);
  const usedInOther = new Map<string, number>();
  const restIngKeys = new Set<string>();

  for (const m of otherMeals) {
    usedInOther.set(m.recipe_id, (usedInOther.get(m.recipe_id) ?? 0) + 1);
    const rec = findRecipeInMemory(m.recipe_id);
    if (rec) {
      for (const k of getFreshIngredientKeys(rec)) restIngKeys.add(k);
    }
  }

  let chosenRecipe: BilingualRecipe | null = null;
  let chosenBasket = consolidateWeeklyBasket(
    plan.meals,
    pantryItems,
    undefined,
    effectiveLocale,
    undefined,
    storeRows,
  );
  let bestScore = -Infinity;

  // Ưu tiên chọn món CHƯA xuất hiện trong tuần (usedInOther === 0) để người dùng đổi món luôn thấy mới lạ!
  for (const maxAllowed of [0, 1]) {
    if (chosenRecipe) break;
    for (const cand of candidates) {
      if (cand.recipe.id === oldMeal.recipe_id) continue;
      if ((usedInOther.get(cand.recipe.id) ?? 0) > maxAllowed) continue;

      const trialMeals = plan.meals.map((m, idx) =>
        idx === targetIdx
          ? { recipe_id: cand.recipe.id, servings }
          : { recipe_id: m.recipe_id, servings: m.servings },
      );
      const trialBasket = consolidateWeeklyBasket(
        trialMeals,
        pantryItems,
        undefined,
        effectiveLocale,
        undefined,
        storeRows,
      );

      if (trialBasket.total_vnd <= plan.budget_vnd) {
        const overlap = getFreshIngredientKeys(cand.recipe).filter((k) =>
          restIngKeys.has(k),
        ).length;
        // Nhiễu nhẹ để nếu bấm đổi món liên tiếp trên cùng 1 ô sẽ xoay vòng qua nhiều món khác nhau
        const score = cand.score + overlap * 0.2 + (Math.random() - 0.5) * 0.16;
        if (score > bestScore) {
          bestScore = score;
          chosenRecipe = cand.recipe;
          chosenBasket = trialBasket;
        }
      }
    }
  }

  if (!chosenRecipe) {
    let minBasketCost = Infinity;
    for (const cand of candidates) {
      if (cand.recipe.id === oldMeal.recipe_id) continue;
      const trialMeals = plan.meals.map((m, idx) =>
        idx === targetIdx
          ? { recipe_id: cand.recipe.id, servings }
          : { recipe_id: m.recipe_id, servings: m.servings },
      );
      const trialBasket = consolidateWeeklyBasket(
        trialMeals,
        pantryItems,
        undefined,
        effectiveLocale,
        undefined,
        storeRows,
      );
      if (trialBasket.total_vnd < minBasketCost) {
        minBasketCost = trialBasket.total_vnd;
        chosenRecipe = cand.recipe;
        chosenBasket = trialBasket;
      }
    }
  }

  if (!chosenRecipe) return plan as WeeklyPlan & BilingualWeeklyPlan;

  const sharedVi: string[] = [];
  const sharedEn: string[] = [];
  for (const ing of chosenRecipe.ingredients) {
    const k = ing.ingredient_id ?? ing.name;
    if (restIngKeys.has(k)) {
      sharedVi.push((ing.name_vi ?? ing.name).toLowerCase());
      sharedEn.push((ing.name_en ?? ing.name).toLowerCase());
    }
  }
  const reasons = buildAutoReasonBilingual(chosenRecipe, sharedVi, sharedEn);
  const nameVi = chosenRecipe.name_vi ?? chosenRecipe.name;
  const nameEn = chosenRecipe.name_en ?? chosenRecipe.name;

  const rawWeights = plan.meals.map((m, idx) => {
    const rec = idx === targetIdx ? chosenRecipe! : findRecipeInMemory(m.recipe_id);
    return Math.max(1000, (rec?.est_cost_per_serving_vnd ?? 15000) * servings);
  });
  const weightSum = rawWeights.reduce((a, b) => a + b, 0) || 1;
  let runningAllocated = 0;

  const updatedMeals: BilingualPlanMeal[] = plan.meals.map((m, idx) => {
    let mealCost: number;
    if (idx === plan.meals.length - 1) {
      mealCost = Math.max(0, chosenBasket.total_vnd - runningAllocated);
    } else {
      mealCost =
        Math.round(((chosenBasket.total_vnd * rawWeights[idx]) / weightSum) / 1000) * 1000;
      if (runningAllocated + mealCost > chosenBasket.total_vnd) {
        mealCost = Math.max(0, chosenBasket.total_vnd - runningAllocated);
      }
      runningAllocated += mealCost;
    }

    if (idx === targetIdx) {
      return {
        ...m,
        recipe_id: chosenRecipe!.id,
        recipe_name: effectiveLocale === 'en' ? nameEn : nameVi,
        recipe_name_vi: nameVi,
        recipe_name_en: nameEn,
        servings,
        est_cost_vnd: mealCost,
        kcal_per_serving: chosenRecipe!.macros.kcal,
        reason: effectiveLocale === 'en' ? reasons.en : reasons.vi,
        reason_vi: reasons.vi,
        reason_en: reasons.en,
      };
    }
    return {
      ...m,
      est_cost_vnd: mealCost,
    };
  });

  return {
    ...plan,
    est_cost_vnd: chosenBasket.total_vnd,
    utilization_pct: chosenBasket.utilization_pct,
    meals: updatedMeals,
  };
}
