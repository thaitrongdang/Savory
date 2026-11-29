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
import { getOpenAIClient } from './embed';
import { expandDietaryExclusions, isRecipeSafeForExclusions } from './normalize';
import { consolidateWeeklyBasket, getActiveStorePriceRows } from './cost';
import {
  findRecipeInMemory,
  retrieveCandidatesForSlot,
  type RankedCandidate,
} from './rag';
import { searchWebRecipesForSlot } from './websearch';

export interface TasteStateHookResult {
  tasteProfile: BilingualTasteProfile | null;
  tasteEmbedding: number[] | null;
  penalizedRecipeIds: Set<string>;
}

type TasteStateProvider = (userId: string) => Promise<TasteStateHookResult>;

let registeredTasteProvider: TasteStateProvider | null = null;

export function registerTasteStateProvider(provider: TasteStateProvider): void {
  registeredTasteProvider = provider;
}

export interface GeneratePlanOptions {
  mockLlmSelector?: (
    candidatesBySlot: Record<MealType, BilingualRecipe[]>,
  ) => Promise<LLMPlanSelection>;
  skipWebSearch?: boolean;
}

function getMondayDateString(now = new Date()): string {
  const d = new Date(now);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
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
    .map((i) => i.ingredient_id ?? i.name_vi ?? i.name)
    .filter((k) => Boolean(k));
}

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
    vi: `Cân bằng dinh dưỡng (${recipe.macros.kcal} kcal), hợp thiết bị bếp sẵn có và vừa khít ngân sách tuần.`,
    en: `Balanced ${recipe.macros.kcal} kcal meal tailored to your kitchen setup and weekly budget.`,
  };
}

function selectMealsDeterministically(
  days: Day[],
  slots: MealType[],
  candidatesBySlot: Record<MealType, RankedCandidate[]>,
  budgetVnd: number,
  servings: number,
): LLMPlanSelection {
  const totalMealsCount = days.length * slots.length;
  const targetPerMealCost = (budgetVnd * 0.8) / Math.max(1, totalMealsCount);

  const usedCounts = new Map<string, number>();
  const activeIngredients = new Set<string>();
  const selectedMeals: LLMPlanSelection['meals'] = [];

  for (const day of days) {
    for (const slot of slots) {
      const pool = candidatesBySlot[slot];
      const maxRepeat = slot === 'breakfast' ? 3 : 2;

      let bestCand = pool[0]?.recipe;
      let bestCompositeScore = -Infinity;

      for (const item of pool) {
        const rec = item.recipe;
        const count = usedCounts.get(rec.id) ?? 0;
        const repeatPenalty = count >= maxRepeat ? -5.0 : count === 1 ? -0.35 : 0;

        const ingKeys = getFreshIngredientKeys(rec);
        let overlapCount = 0;
        for (const k of ingKeys) {
          if (activeIngredients.has(k)) overlapCount++;
        }

        const estMealCost = (rec.est_cost_per_serving_vnd ?? 20000) * servings;
        const costPenalty =
          estMealCost > targetPerMealCost
            ? -((estMealCost - targetPerMealCost) / Math.max(10000, targetPerMealCost)) * 0.65
            : 0.15;

        const composite = item.score + overlapCount * 0.28 + costPenalty + repeatPenalty;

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
        usedCounts.set(bestCand.id, (usedCounts.get(bestCand.id) ?? 0) + 1);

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
    summary_vi: `Thực đơn ${days.length} ngày được tối ưu gộp chéo nguyên liệu tươi tại Co.op & GO! để tiết kiệm chi phí tối đa.`,
    summary_en: `Your ${days.length}-day meal plan cross-utilizes fresh Co.op & GO! ingredients to maximize savings with minimal food waste.`,
  };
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
    candidatesBySlot[slot].slice(0, 28).map((c) => ({
      id: c.recipe.id,
      vi: c.recipe.name_vi ?? c.recipe.name,
      en: c.recipe.name_en ?? c.recipe.name,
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
    '2. Do NOT repeat any lunch/dinner recipe more than 2 times across the week.',
    '3. CROSS-UTILIZE INGREDIENTS: Prefer dishes that share core fresh proteins and vegetables across multiple days so supermarket packs at Co.op and GO! are used completely without waste.',
    `4. Keep the sum of cost_for_household under ${Math.round(budgetVnd * 0.82)} VND so rounded supermarket packs fit strictly inside the ${budgetVnd} VND weekly budget.`,
    '5. Write concise 1-sentence reason_vi (Vietnamese) and reason_en (English) for each meal, plus summary_vi and summary_en.',
  ].join('\n');

  const userPayload = {
    days,
    meals: slots,
    servings,
    budget_vnd: budgetVnd,
    diet: profile.diet,
    goal: profile.goal,
    pantry_items: profile.pantry_items ?? [],
    taste_summary: taste?.summary ?? null,
    candidates: Object.fromEntries(slots.map((s) => [s, formatSlotCandidates(s)])),
  };

  try {
    const completion = await client.chat.completions.parse(
      {
        model: 'gpt-4o-mini',
        temperature: 0.3,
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

  const usedCounts = new Map<string, number>();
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

      const maxRepeat = slot === 'breakfast' ? 3 : 2;
      const proposed = rawLookup.get(`${day}:${slot}`);
      let chosen: BilingualRecipe | undefined = proposed
        ? validSlotMap[slot].get(proposed.recipe_id)
        : undefined;

      if (
        !chosen ||
        !isRecipeSafeForExclusions(chosen, exclusions).safe ||
        (usedCounts.get(chosen.id) ?? 0) >= maxRepeat
      ) {
        chosen =
          candidatePool.find(
            (c) =>
              (usedCounts.get(c.recipe.id) ?? 0) < maxRepeat &&
              isRecipeSafeForExclusions(c.recipe, exclusions).safe,
          )?.recipe ?? candidatePool[0].recipe;
      }

      usedCounts.set(chosen.id, (usedCounts.get(chosen.id) ?? 0) + 1);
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

  const budgetFriendlyPool: Record<MealType, BilingualRecipe[]> = {
    breakfast: [...candidatesBySlot.breakfast]
      .sort((a, b) => (a.recipe.est_cost_per_serving_vnd ?? 0) - (b.recipe.est_cost_per_serving_vnd ?? 0))
      .slice(0, 22)
      .map((c) => c.recipe),
    lunch: [...candidatesBySlot.lunch]
      .sort((a, b) => (a.recipe.est_cost_per_serving_vnd ?? 0) - (b.recipe.est_cost_per_serving_vnd ?? 0))
      .slice(0, 24)
      .map((c) => c.recipe),
    dinner: [...candidatesBySlot.dinner]
      .sort((a, b) => (a.recipe.est_cost_per_serving_vnd ?? 0) - (b.recipe.est_cost_per_serving_vnd ?? 0))
      .slice(0, 24)
      .map((c) => c.recipe),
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
    'Tỏi',
    'Hành tím',
    'Hành lá',
    'Gừng',
    'Tiêu đen',
    'Hạt nêm',
  ]);
  const bannedExpensiveIngIds = new Set<string>();
  let guardIter = 0;

  while (currentBasket.total_vnd > budgetVnd && guardIter < 28) {
    guardIter++;
    let bestTotalAfterSwap = currentBasket.total_vnd;
    let bestSwapIdx = -1;
    let bestReplacement: BilingualRecipe | null = null;

    for (let i = 0; i < workingMeals.length; i++) {
      const slot = workingMeals[i].meal;
      const oldRec = workingMeals[i].recipe;
      const maxRepeat = slot === 'breakfast' ? 4 : 3;

      for (const candRec of budgetFriendlyPool[slot]) {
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

    if (bestSwapIdx >= 0 && bestReplacement) {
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

    // PACK-ELIMINATION: Loại bỏ khay sản phẩm đắt nhất đang bị chia sẻ giữa 2–3 bữa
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
      const alt = budgetFriendlyPool[slot].find(
        (cand) =>
          !cand.ingredients.some((ing) =>
            bannedExpensiveIngIds.has(ing.ingredient_id ?? ing.name),
          ),
      );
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
  const summaryVi =
    guardIter > 0 || !rawSelection.summary_vi
      ? `Thực đơn ${days.length} ngày cho ${servings} khẩu phần gộp chéo nguyên liệu (${currentBasket.utilization_pct}% tận dụng), tổng giỏ hàng ${currentBasket.total_vnd.toLocaleString('vi-VN')}đ (tiết kiệm ${savedVnd.toLocaleString('vi-VN')}đ).`
      : rawSelection.summary_vi;
  const summaryEn =
    guardIter > 0 || !rawSelection.summary_en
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

  const [tasteState, storeRows] = await Promise.all([
    registeredTasteProvider
      ? registeredTasteProvider(userId)
      : Promise.resolve<TasteStateHookResult>({
          tasteProfile: null,
          tasteEmbedding: null,
          penalizedRecipeIds: new Set(),
        }),
    getActiveStorePriceRows(),
  ]);

  const uniqueSlots = Array.from(new Set(slots));
  const retrievedEntries = await Promise.all(
    uniqueSlots.map(async (slot) => {
      let ranked = await retrieveCandidatesForSlot(profile, slot, {
        tasteProfile: tasteState.tasteProfile,
        tasteEmbedding: tasteState.tasteEmbedding,
        penalizedRecipeIds: tasteState.penalizedRecipeIds,
        limit: 80,
      });

      if (ranked.length < 8 && !options?.skipWebSearch) {
        const webAdded = await searchWebRecipesForSlot(profile, slot, 2);
        if (webAdded.length > 0) {
          ranked = await retrieveCandidatesForSlot(profile, slot, {
            tasteProfile: tasteState.tasteProfile,
            tasteEmbedding: tasteState.tasteEmbedding,
            penalizedRecipeIds: tasteState.penalizedRecipeIds,
            limit: 80,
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
    );
  }

  return verifyAndRepairSelection(
    rawSelection,
    days,
    slots,
    candidatesBySlot,
    profile,
    effectiveBudget,
    servings,
    effectiveLocale,
    storeRows,
  );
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
  const [candidates, storeRows] = await Promise.all([
    retrieveCandidatesForSlot(profile, slot, { limit: 30 }),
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

  for (const cand of candidates) {
    if (cand.recipe.id === oldMeal.recipe_id) continue;
    if ((usedInOther.get(cand.recipe.id) ?? 0) >= 2) continue;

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
      const score = cand.score + overlap * 0.25;
      if (score > bestScore) {
        bestScore = score;
        chosenRecipe = cand.recipe;
        chosenBasket = trialBasket;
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
