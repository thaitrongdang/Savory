/**
 * Dọn và nạp lại tài khoản demo cho BGK (chạy lại bao nhiêu lần cũng được, ví dụ ngay trước khi nộp bài):
 *   npm run seed:demo                 → dọn sạch + AI lên thực đơn mới (số liệu có thể khác lần trước)
 *   npm run seed:demo -- --keep-plan  → dọn sạch nhưng GIỮ thực đơn tuần này (số liệu slide không đổi)
 * Cần DEMO_EMAIL, DEMO_PASSWORD, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY trong .env.local.
 *
 * Chỉ đụng tới đúng user có email = DEMO_EMAIL:
 *  1. Tạo user nếu chưa có, đặt lại mật khẩu.
 *  2. Hồ sơ ăn uống = đúng hồ sơ demo của app (data/mock.ts → defaultProfile) để app và server khớp nhau.
 *  3. Xoá dữ liệu cũ: đơn + thanh toán, sổ cái ví, sổ tiết kiệm, thực đơn, chấm sao, hồ sơ khẩu vị, lượt dùng AI.
 *  4. Lịch sử 4 tuần trước: ngân sách 600k, đi chợ, chuyển phần dư vào sổ tiết kiệm (tổng 420.000đ).
 *  5. AI lên thực đơn tuần này (cùng đường đi với POST /api/plan/generate) — chưa mua, để BGK tự đi luồng
 *     Giỏ hàng → VietQR → Giả lập thanh toán → Chuyển tiền dư vào Sổ tiết kiệm.
 *  6. 6 lượt chấm sao trên món của thực đơn rồi cập nhật hồ sơ khẩu vị.
 * Cuối cùng in ra các con số để điền vào slide ([CHI_TUẦN], [DƯ_TUẦN], [TÍCH_LŨY_NĂM]).
 */
import { generateWeeklyPlan, updateTasteProfile } from '@/lib/ai';
import { toApiProfile } from '@/lib/api/mappers';
import { defaultProfile } from '@/data/mock';
import { createAdminClient } from '@/lib/supabase/admin';
import { buildCartFromPlan } from '@/lib/payments/cart';
import { estimateIngredientCost, getRecipe } from '@/app/api/_lib/ai';
import { getProfile } from '@/app/api/_lib/profile';
import { currentWeekStart } from '@/app/api/_lib/week';
import type { WeeklyPlan } from '@/lib/contract';

const BUDGET = defaultProfile.weeklyBudget;
/** Phần dư 4 tuần trước (cũ → mới), tổng 420.000đ. */
const PAST_SURPLUS = [104000, 96000, 132000, 88000];
const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

function addDays(isoDate: string, days: number, hourVn: number) {
  const d = new Date(`${isoDate}T00:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(d.getUTCHours() + hourVn);
  return d.toISOString();
}

async function main() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) throw new Error('Thiếu DEMO_EMAIL hoặc DEMO_PASSWORD trong .env.local');
  const admin = createAdminClient();

  // 1. User demo
  const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) throw listErr;
  let user = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  const meta = { full_name: defaultProfile.displayName };
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: meta });
    if (error) throw error;
    user = data.user;
    console.log('Đã tạo user demo');
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password, user_metadata: meta });
    if (error) throw error;
    console.log('User demo đã có: đặt lại mật khẩu');
  }
  const userId = user.id;

  // 2. Hồ sơ = hồ sơ demo của app
  const { error: pErr } = await admin
    .from('profiles')
    .upsert({ id: userId, ...toApiProfile(defaultProfile), updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (pErr) throw pErr;
  console.log(`Hồ sơ: ${defaultProfile.adults} người lớn, bữa trưa + tối × 7 ngày, ngân sách ${vnd(BUDGET)}, dị ứng ${defaultProfile.allergies.join(', ')}`);

  // --keep-plan: giữ nguyên thực đơn đang active của tuần này để số liệu trong slide/video không đổi.
  const keepPlan = process.argv.includes('--keep-plan');
  let keptPlan: Awaited<ReturnType<typeof generateWeeklyPlan>> | null = null;
  if (keepPlan) {
    const { data } = await admin
      .from('meal_plans')
      .select('week_start, plan_json')
      .eq('user_id', userId)
      .eq('status', 'active')
      .maybeSingle();
    if (data && data.week_start === currentWeekStart()) keptPlan = data.plan_json;
    else console.warn('--keep-plan: không có thực đơn của tuần này để giữ, sẽ tạo thực đơn mới.');
  }

  // 3. Xoá dữ liệu cũ (payments xoá theo orders nhờ on delete cascade)
  for (const table of ['orders', 'wallet_ledger', 'savings_ledger', 'meal_plans', 'ratings', 'taste_profiles', 'api_usage']) {
    const { error, count } = await admin.from(table).delete({ count: 'exact' }).eq('user_id', userId);
    if (error) throw new Error(`Xoá ${table} lỗi: ${error.message}`);
    console.log(`  xoá ${table}: ${count ?? 0} dòng`);
  }

  // 4. Lịch sử 4 tuần trước
  const thisWeek = currentWeekStart();
  const wallet: Record<string, unknown>[] = [];
  const savings: Record<string, unknown>[] = [];
  PAST_SURPLUS.forEach((surplus, i) => {
    // 7h sáng giờ VN = 0h UTC cùng ngày → cắt 10 ký tự ra đúng ngày Thứ Hai
    const weekStart = addDays(thisWeek, -7 * (PAST_SURPLUS.length - i), 7).slice(0, 10);
    const label = `${weekStart.slice(8, 10)}/${weekStart.slice(5, 7)}`;
    const ref = `seed-${weekStart}`;
    wallet.push(
      { user_id: userId, week_start: weekStart, type: 'budget', amount_vnd: BUDGET, ref_id: ref, created_at: addDays(weekStart, 0, 8) },
      { user_id: userId, week_start: weekStart, type: 'spend', amount_vnd: -(BUDGET - surplus), ref_id: ref, created_at: addDays(weekStart, 1, 19) },
      { user_id: userId, week_start: weekStart, type: 'to_savings', amount_vnd: -surplus, ref_id: ref, created_at: addDays(weekStart, 6, 20) },
    );
    savings.push({ user_id: userId, amount_vnd: surplus, note: `Dư ngân sách tuần ${label}`, ref_id: ref, created_at: addDays(weekStart, 6, 20) });
  });
  const { error: wErr } = await admin.from('wallet_ledger').insert(wallet);
  if (wErr) throw wErr;
  const { error: sErr } = await admin.from('savings_ledger').insert(savings);
  if (sErr) throw sErr;
  const savedBefore = PAST_SURPLUS.reduce((a, b) => a + b, 0);
  console.log(`Lịch sử 4 tuần: sổ tiết kiệm ${vnd(savedBefore)}`);

  // 5. Thực đơn tuần này (giống POST /api/plan/generate)
  const profile = await getProfile(admin, userId);
  if (!profile) throw new Error('Không đọc lại được hồ sơ demo');
  // Planner chỉ cam kết "≤ ngân sách", không cố để dư. Tuần demo kể chuyện tiết kiệm nên nhờ AI nhắm
  // 85% ngân sách (đúng mức prompt của planner vốn hướng tới); ngân sách ghi sổ vẫn là 600k, phần dư là thật.
  // Tạo vài phương án (khi có OPENAI_API_KEY mỗi lần một khác), giữ phương án rẻ nhất mà vẫn ≥ 8 món khác nhau.
  // est_cost_vnd của planner = tổng giỏ thật ở siêu thị rẻ hơn (đã kiểm chứng khớp từng đồng).
  const TARGET = Math.round(BUDGET * 0.85);
  const GOOD_SURPLUS = BUDGET - TARGET;
  const ATTEMPTS = 4;
  if (!keptPlan && !process.env.OPENAI_API_KEY) console.warn('Chưa có OPENAI_API_KEY: planner dùng bộ chọn món cố định (không gọi AI).');
  if (!keptPlan) console.log(`AI lên thực đơn, mục tiêu ≤ ${vnd(TARGET)} trên ngân sách ${vnd(BUDGET)}...`);
  let plan: Awaited<ReturnType<typeof generateWeeklyPlan>> | null = keptPlan;
  if (keptPlan) console.log(`Giữ thực đơn tuần này: giỏ ${vnd(keptPlan.est_cost_vnd)}`);
  for (let i = 1; i <= (keptPlan ? 0 : ATTEMPTS); i++) {
    const cand = await generateWeeklyPlan(userId, profile, TARGET, 'vi');
    const distinct = new Set(cand.meals.map((m) => m.recipe_id)).size;
    const candSurplus = BUDGET - cand.est_cost_vnd;
    console.log(`  phương án ${i}: giỏ ${vnd(cand.est_cost_vnd)}, dư ${vnd(candSurplus)}, ${distinct} món khác nhau`);
    const ok = distinct >= 8 && candSurplus >= 0;
    if (ok && (!plan || cand.est_cost_vnd < plan.est_cost_vnd)) plan = cand;
    if (plan && BUDGET - plan.est_cost_vnd >= GOOD_SURPLUS) break;
  }
  if (!plan) throw new Error('AI chưa tạo được thực đơn hợp lệ, hãy chạy lại script.');
  // Tóm tắt của planner tính "tiết kiệm" theo mục tiêu 85%; viết lại theo ngân sách thật.
  const days = new Set(plan.meals.map((m) => m.day)).size;
  const servings = plan.meals[0]?.servings ?? 2;
  const left = BUDGET - plan.est_cost_vnd;
  plan.summary_vi = `Thực đơn ${days} ngày cho ${servings} khẩu phần, gộp chéo nguyên liệu (${plan.utilization_pct}% tận dụng). Tổng giỏ hàng ${vnd(plan.est_cost_vnd)}, dư ${vnd(left)} so với ngân sách ${vnd(BUDGET)}.`;
  plan.summary_en = `${days}-day plan for ${servings} servings with ${plan.utilization_pct}% ingredient utilization. Basket total ${plan.est_cost_vnd.toLocaleString('en-US')} VND, ${left.toLocaleString('en-US')} VND under the ${BUDGET.toLocaleString('en-US')} VND budget.`;
  plan.summary = plan.summary_vi;
  plan.budget_vnd = BUDGET;
  const weekStart = plan.week_start || thisWeek;
  const { data: planId, error: aErr } = await admin.rpc('activate_plan', {
    p_user: userId,
    p_week_start: weekStart,
    p_budget: BUDGET,
    p_est_cost: plan.est_cost_vnd,
    p_plan: { ...plan, week_start: weekStart, budget_vnd: BUDGET },
  });
  if (aErr) throw aErr;

  // 6. Chấm sao + hồ sơ khẩu vị
  const recipeIds = [...new Set(plan.meals.map((m) => m.recipe_id))];
  const stars = [5, 5, 5, 4, 4, 2];
  const ratings = recipeIds.slice(0, stars.length).map((recipe_id, i) => ({
    user_id: userId,
    recipe_id,
    stars: stars[i],
    comment: stars[i] <= 2 ? 'Lý do: Hơi mặn so với khẩu vị nhà mình' : stars[i] === 5 ? 'Cả nhà ăn hết sạch' : null,
  }));
  const { error: rErr } = await admin.from('ratings').insert(ratings);
  if (rErr) throw rErr;
  try {
    await updateTasteProfile(userId);
  } catch (err) {
    console.warn('Cập nhật hồ sơ khẩu vị lỗi (bỏ qua):', err instanceof Error ? err.message : err);
  }

  // Giỏ hàng thật (cùng hàm với /api/cart/from-plan) để in số cho slide
  const fullPlan = { ...plan, plan_id: planId as string, week_start: weekStart, budget_vnd: BUDGET } as unknown as WeeklyPlan;
  const deps = { admin, getRecipe, estimateIngredientCost };
  const [coop, go] = await Promise.all([
    buildCartFromPlan(fullPlan, { store: 'coop', pantryItems: profile.pantry_items }, deps),
    buildCartFromPlan(fullPlan, { store: 'go', pantryItems: profile.pantry_items }, deps),
  ]);
  const cheapest = coop.total_vnd <= go.total_vnd ? coop : go;
  const surplus = BUDGET - cheapest.total_vnd;

  console.log('\n=== Tài khoản demo đã sẵn sàng ===');
  console.log(`Thực đơn: ${plan.meals.length} bữa, ${recipeIds.length} món khác nhau, ${ratings.length} lượt chấm sao`);
  console.log(`Giỏ hàng: Co.op ${vnd(coop.total_vnd)} · GO! ${vnd(go.total_vnd)} → rẻ nhất ${cheapest.store === 'coop' ? 'Co.op Online' : 'GO!'}`);
  console.log(`Sổ tiết kiệm trước tuần này: ${vnd(savedBefore)}`);
  console.log('\nSố điền vào slide:');
  console.log(`  [CHI_TUẦN]      = ${vnd(cheapest.total_vnd)}`);
  console.log(`  [DƯ_TUẦN]       = ${vnd(surplus)}`);
  console.log(`  [TÍCH_LŨY_NĂM]  = ${vnd(surplus * 52)}`);
  if (surplus < 0) console.warn('Cảnh báo: giỏ hàng vượt ngân sách, hãy chạy lại script.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
