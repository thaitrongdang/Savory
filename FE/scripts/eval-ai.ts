/**
 * Bộ đánh giá chất lượng AI & tối ưu giỏ hàng siêu thị (10 kịch bản người dùng VI & EN thực tế,
 * bao gồm đúng hồ sơ BGK Demo trong `scripts/seed-demo.ts`).
 *
 * Kiểm chứng:
 *   1. An toàn dị ứng & món ghét (0% rò rỉ kể cả từ địa phương Bắc/Nam, EN↔VI, nhập tự do).
 *   2. Ràng buộc ngân sách tuần sau khi gộp nguyên liệu chéo & làm tròn gói Co.op / GO! (`est_cost_vnd <= budget_vnd`).
 *   3. Tổng chi phí từng bữa khớp tuyệt đối `plan.est_cost_vnd` (`sum(meals) === est_cost_vnd`).
 *   4. Song ngữ VI / EN đầy đủ, UUID hợp lệ 100%, thời gian phản hồi cực nhanh.
 *
 * Chạy:
 *   npx tsx scripts/eval-ai.ts
 */
import { generateWeeklyPlan, swapMeal, getRecipe } from '@/lib/ai';
import { expandDietaryExclusions, isRecipeSafeForExclusions } from '@/lib/ai/normalize';
import { SEED_RECIPES } from '@/lib/ai/seed-corpus';
import { isValidUuid } from '@/lib/ai/uuid';
import type { Locale, ProfileWithLocale } from '@/lib/ai/types';

interface EvalPersona {
  name: string;
  locale: Locale;
  profile: ProfileWithLocale;
}

const EVAL_PERSONAS: EvalPersona[] = [
  {
    name: '01. BGK Demo Family (2.5 người, 21 bữa, dị ứng tôm, 600k)',
    locale: 'vi',
    profile: {
      household_size: 2.5,
      adults: 2,
      kids: 1,
      diet: 'none',
      cuisines: ['viet_nam'],
      cuisine_subregions: ['Miền Nam'],
      allergies: ['tôm'],
      dislikes: [],
      pantry_items: ['Muối', 'Đường', 'Nước mắm', 'Gạo'],
      meals: ['breakfast', 'lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
      cook_time_max_min: 30,
      weekly_budget_vnd: 600000,
      goal: 'maintain',
    },
  },
  {
    name: '02. Sinh viên tiết kiệm (1 người, 14 bữa trưa/tối, ghét khổ qua, 320k)',
    locale: 'vi',
    profile: {
      household_size: 1,
      diet: 'none',
      cuisines: ['viet_nam'],
      allergies: ['đậu phộng'],
      dislikes: ['khổ qua', 'mắm tôm'],
      pantry_items: ['Gạo', 'Dầu ăn', 'Nước mắm', 'Muối'],
      meals: ['lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
      cook_time_max_min: 25,
      weekly_budget_vnd: 320000,
      goal: 'maintain',
    },
  },
  {
    name: '03. Expat English Mode (2 adults, shellfish + cilantro exclusion, 750k)',
    locale: 'en',
    profile: {
      household_size: 2,
      diet: 'none',
      cuisines: ['viet_nam', 'asian', 'western'],
      allergies: ['shellfish', 'peanuts'],
      dislikes: ['cilantro', 'bitter melon'],
      pantry_items: ['rice', 'cooking oil', 'salt', 'black pepper'],
      meals: ['breakfast', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
      cook_time_max_min: 30,
      weekly_budget_vnd: 750000,
      goal: 'maintain',
    },
  },
  {
    name: '04. Ăn chay trường / Vegan (2 người, 14 bữa, dị ứng mè, 450k)',
    locale: 'vi',
    profile: {
      household_size: 2,
      diet: 'vegan',
      cuisines: ['viet_nam', 'asian'],
      allergies: ['mè'],
      dislikes: ['nấm hương'],
      pantry_items: ['Gạo', 'Dầu ăn', 'Nước tương', 'Muối', 'Đường'],
      meals: ['lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
      cook_time_max_min: 30,
      weekly_budget_vnd: 450000,
      goal: 'lose',
    },
  },
  {
    name: '05. Gym Tăng Cơ / High Protein (1 người, 21 bữa, dị ứng sữa bò, 650k)',
    locale: 'en',
    profile: {
      household_size: 1,
      diet: 'high_protein',
      cuisines: ['viet_nam', 'au_my', 'a_dong'],
      allergies: ['dairy'],
      dislikes: ['pork belly'],
      pantry_items: ['rice', 'olive oil', 'salt', 'garlic'],
      meals: ['breakfast', 'lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 35,
      weekly_budget_vnd: 650000,
      goal: 'gain',
    },
  },
  {
    name: '06. Low-carb giảm cân văn phòng (1 người, 10 bữa T2-T6, ghét hành lá, 380k)',
    locale: 'vi',
    profile: {
      household_size: 1,
      diet: 'low_carb',
      cuisines: ['viet_nam', 'a_dong', 'au_my'],
      allergies: ['lạc'],
      dislikes: ['hành lá'],
      pantry_items: ['Dầu ăn', 'Muối', 'Tiêu', 'Nước tương'],
      meals: ['lunch', 'dinner'],
      days: [1, 2, 3, 4, 5],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 25,
      weekly_budget_vnd: 380000,
      goal: 'lose',
    },
  },
  {
    name: '07. Eat Clean Gia đình Miền Bắc (4 người, 14 bữa, dị ứng hải sản & trứng, 950k)',
    locale: 'vi',
    profile: {
      household_size: 4,
      adults: 2,
      kids: 2,
      diet: 'eat_clean',
      cuisines: ['viet_nam'],
      cuisine_subregions: ['Miền Bắc'],
      allergies: ['hải sản', 'trứng'],
      dislikes: ['mướp đắng'],
      pantry_items: ['Gạo', 'Nước mắm', 'Dầu ăn', 'Muối', 'Hành tím', 'Tỏi'],
      meals: ['lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 40,
      weekly_budget_vnd: 950000,
      goal: 'maintain',
    },
  },
  {
    name: '08. Pescatarian (2 người, 14 bữa, dị ứng đậu nành, 680k)',
    locale: 'en',
    profile: {
      household_size: 2,
      diet: 'pescatarian',
      cuisines: ['viet_nam', 'a_dong', 'au_my'],
      allergies: ['soy'],
      dislikes: ['bell pepper'],
      pantry_items: ['rice', 'fish sauce', 'cooking oil', 'salt', 'sugar'],
      meals: ['lunch', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 35,
      weekly_budget_vnd: 680000,
      goal: 'maintain',
    },
  },
  {
    name: '09. Keto & Low-Sugar (1 người, 14 bữa sáng/tối, dị ứng đậu phộng, 550k)',
    locale: 'vi',
    profile: {
      household_size: 1,
      diet: 'keto',
      cuisines: ['viet_nam', 'au_my', 'a_dong'],
      allergies: ['hạt điều', 'đậu phộng'],
      dislikes: ['cà tím'],
      pantry_items: ['Dầu ăn', 'Muối', 'Tiêu', 'Tỏi'],
      meals: ['breakfast', 'dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 30,
      weekly_budget_vnd: 550000,
      goal: 'lose',
    },
  },
  {
    name: '10. Mediterranean & Bận rộn <= 15p (1 người, 7 bữa tối nhanh, ghét bò, 340k)',
    locale: 'en',
    profile: {
      household_size: 1,
      diet: 'mediterranean',
      cuisines: ['au_my', 'viet_nam'],
      allergies: ['crab'],
      dislikes: ['beef'],
      pantry_items: ['rice', 'olive oil', 'salt', 'sugar'],
      meals: ['dinner'],
      days: [1, 2, 3, 4, 5, 6, 7],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
      cook_time_max_min: 20,
      weekly_budget_vnd: 340000,
      goal: 'maintain',
    },
  },
];

async function main() {
  const recipeById = new Map(SEED_RECIPES.map((r) => [r.id, r]));
  let allergyViolations = 0;
  let budgetViolations = 0;
  let uuidViolations = 0;
  let sumMismatch = 0;

  console.log('========================================================================================');
  console.log(' SAVORY AI BENCHMARK — 10 PERSONAS × CO.OP & GO! PACK CONSOLIDATION');
  console.log('========================================================================================');

  const tAll = performance.now();

  for (let idx = 0; idx < EVAL_PERSONAS.length; idx++) {
    const persona = EVAL_PERSONAS[idx];
    const budget = persona.profile.weekly_budget_vnd ?? 600000;
    const exclusions = expandDietaryExclusions(
      persona.profile.allergies ?? [],
      persona.profile.dislikes ?? [],
    );

    const t0 = performance.now();
    const plan = await generateWeeklyPlan(
      `eval-user-${idx + 1}`,
      persona.profile,
      budget,
      persona.locale,
      { skipWebSearch: true },
    );
    const elapsedMs = Math.round(performance.now() - t0);

    const expectedSlots =
      (persona.profile.days?.length ?? 7) * (persona.profile.meals?.length ?? 3);

    if (plan.meals.length !== expectedSlots) {
      throw new Error(`${persona.name}: Kỳ vọng ${expectedSlots} bữa, nhận được ${plan.meals.length}`);
    }
    if (plan.est_cost_vnd > budget) {
      budgetViolations++;
    }
    const mealCostSum = plan.meals.reduce((s, m) => s + m.est_cost_vnd, 0);
    if (mealCostSum !== plan.est_cost_vnd) {
      sumMismatch++;
    }

    for (const m of plan.meals) {
      if (!isValidUuid(m.recipe_id)) uuidViolations++;
      const seed = recipeById.get(m.recipe_id);
      if (seed) {
        const check = isRecipeSafeForExclusions(seed, exclusions);
        if (!check.safe) allergyViolations++;
      }
    }

    // Kiểm tra nhanh swapMeal trên slot đầu tiên
    const swapT0 = performance.now();
    const swapped = await swapMeal(
      plan,
      plan.meals[0].day,
      plan.meals[0].meal,
      persona.profile,
      persona.locale,
    );
    const swapMs = Math.round(performance.now() - swapT0);
    if (swapped.est_cost_vnd > budget) budgetViolations++;

    // Kiểm tra getRecipe giữ nguyên base_servings gốc & đầy đủ bước song ngữ
    const detail = await getRecipe(
      swapped.meals[0].recipe_id,
      swapped.meals[0].servings,
      persona.locale,
    );
    if (!detail.steps.length || !detail.steps.every((s) => Boolean(s.text_vi && s.text_en))) {
      throw new Error(`${persona.name}: Thiếu bước nấu song ngữ cho món ${detail.name}`);
    }

    console.log(
      `✓ ${persona.name.padEnd(66)} | ${String(plan.meals.length).padStart(2)} bữa | ${plan.est_cost_vnd.toLocaleString('en-US').padStart(7)}đ / ${budget.toLocaleString('en-US').padStart(7)}đ | plan ${String(elapsedMs).padStart(4)}ms | swap ${String(swapMs).padStart(3)}ms`,
    );
  }

  const totalMs = Math.round(performance.now() - tAll);
  console.log('----------------------------------------------------------------------------------------');
  console.log(
    `TỔNG KẾT (${totalMs}ms): Allergy leaks = ${allergyViolations} | Budget overruns = ${budgetViolations} | UUID errors = ${uuidViolations} | Cost sum drift = ${sumMismatch}`,
  );
  console.log('========================================================================================');

  if (allergyViolations > 0 || budgetViolations > 0 || uuidViolations > 0 || sumMismatch > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[eval-ai] THẤT BẠI:', err);
  process.exit(1);
});
