/**
 * Tạo / cập nhật tài khoản demo cho BGK + hồ sơ ăn uống mẫu.
 *   npx tsx --env-file=.env.local scripts/seed-demo.ts
 * Cần DEMO_EMAIL, DEMO_PASSWORD, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY trong .env.local.
 * Chạy lại an toàn. (Plan, đơn đã thanh toán, tiết kiệm mẫu: bổ sung ngày 1/12.)
 */
import { createAdminClient } from '@/lib/supabase/admin';

async function main() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) throw new Error('Thiếu DEMO_EMAIL hoặc DEMO_PASSWORD trong .env.local');
  const admin = createAdminClient();

  // Tìm user theo email (danh sách nhỏ, 1 trang là đủ cho dự án thi)
  const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) throw listErr;
  let user = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: 'Gia đình Savory' },
    });
    if (error) throw error;
    user = data.user;
    console.log('Đã tạo user demo', user.id);
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) throw error;
    console.log('User demo đã có, cập nhật mật khẩu', user.id);
  }

  const { error: pErr } = await admin.from('profiles').upsert(
    {
      id: user.id,
      display_name: 'Gia đình Savory',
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
      keep_goal_simple: true,
      macro_targets: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (pErr) throw pErr;
  console.log('Đã ghi hồ sơ demo (2 người lớn + 1 trẻ em, 600k/tuần, dị ứng tôm).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
