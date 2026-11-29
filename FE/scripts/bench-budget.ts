/**
 * Đo bộ chặn ngân sách của planner: chạy generateWeeklyPlan nhiều lần với lựa chọn khởi đầu ngẫu nhiên
 * (thay cho LLM), offline (kho món mẫu + giá trong 002_store_prices.sql), rồi đếm số plan vượt ngân sách.
 *   npx tsx scripts/bench-budget.ts
 */
import { generateWeeklyPlan } from '@/lib/ai';
import type { MealType } from '@/lib/ai/types';

type Scenario = { budget: number; adults: number; meals: MealType[]; runs: number };
const scenarios: Scenario[] = [
  { budget: 600000, adults: 2, meals: ['lunch', 'dinner'], runs: 12 },
  { budget: 600000, adults: 2, meals: ['breakfast', 'lunch', 'dinner'], runs: 12 },
  { budget: 400000, adults: 2, meals: ['lunch', 'dinner'], runs: 12 },
  { budget: 300000, adults: 1, meals: ['lunch', 'dinner'], runs: 12 },
  { budget: 1000000, adults: 4, meals: ['breakfast', 'lunch', 'dinner'], runs: 6 },
  // Ngân sách thấp hơn mức tối thiểu: phải vượt, app cần báo rõ thay vì im lặng.
  { budget: 200000, adults: 2, meals: ['breakfast', 'lunch', 'dinner'], runs: 2 },
];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  for (const sc of scenarios) {
    let over = 0;
    let worst = 0;
    const distinct: number[] = [];
    const t0 = Date.now();
    for (let r = 0; r < sc.runs; r++) {
      const plan = await generateWeeklyPlan(
        `bench-${r}`,
        {
          household_size: sc.adults,
          adults: sc.adults,
          kids: 0,
          diet: 'none',
          cuisines: ['viet_nam'],
          allergies: [],
          dislikes: [],
          pantry_items: [],
          meals: sc.meals,
          days: [1, 2, 3, 4, 5, 6, 7],
          equipment: ['stove', 'rice_cooker'],
          cook_time_max_min: 30,
          weekly_budget_vnd: sc.budget,
          goal: 'maintain',
        },
        sc.budget,
        'vi',
        {
          skipWebSearch: true,
          mockLlmSelector: async (cands) => ({
            meals: ([1, 2, 3, 4, 5, 6, 7] as const).flatMap((d) =>
              sc.meals.map((m) => ({ day: d, meal: m, recipe_id: pick(cands[m]).id, reason_vi: '', reason_en: '' })),
            ),
            summary_vi: '',
            summary_en: '',
          }),
        },
      );
      const excess = plan.est_cost_vnd - sc.budget;
      if (excess > 0) over++;
      worst = Math.max(worst, excess);
      distinct.push(new Set(plan.meals.map((m) => m.recipe_id)).size);
    }
    const avgMs = Math.round((Date.now() - t0) / sc.runs);
    console.log(
      `${sc.budget.toLocaleString('vi-VN')}đ · ${sc.adults} người · ${sc.meals.length * 7} bữa → vượt ${over}/${sc.runs}` +
        (over ? ` (tệ nhất +${worst.toLocaleString('vi-VN')}đ)` : '') +
        ` · món khác nhau ${Math.min(...distinct)}–${Math.max(...distinct)} · ${avgMs}ms/plan`,
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
