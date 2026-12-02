import { z } from 'zod';

export const DIETS = [
  'none',
  'eat_clean',
  'high_protein',
  'vegetarian',
  'vegan',
  'keto',
  'low_carb',
  'mediterranean',
  'low_sugar',
] as const;

export const MEALS = ['breakfast', 'lunch', 'dinner'] as const;

const textList = z.array(z.string().trim().min(1).max(80)).max(50);

export const MacroTargetsSchema = z.object({
  kcal_per_day: z.number().positive().max(10000),
  protein_g: z.number().nonnegative().max(1000),
  carb_g: z.number().nonnegative().max(2000),
  fat_g: z.number().nonnegative().max(1000),
});

export const ProfileSchema = z.object({
  household_size: z.number().min(1, 'Số khẩu phần phải từ 1 trở lên'),
  adults: z.number().int().min(0).optional(),
  kids: z.number().int().min(0).optional(),
  diet: z.enum(DIETS).default('none'),
  cuisines: textList.optional(),
  cuisine_subregions: textList.optional(),
  allergies: textList.default([]),
  dislikes: textList.default([]),
  pantry_items: textList.optional(),
  meals: z.array(z.enum(MEALS)).min(1, 'Chọn ít nhất 1 bữa').optional(),
  days: z
    .array(z.number().int().min(1).max(7))
    .min(1, 'Chọn ít nhất 1 ngày')
    .optional(),
  equipment: textList.default([]),
  cook_time_max_min: z.number().int().min(5).max(240),
  weekly_budget_vnd: z
    .number()
    .int()
    .min(100000, 'Ngân sách tuần tối thiểu 100.000đ')
    .max(100_000_000),
  goal: z.enum(['maintain', 'lose', 'gain']).default('maintain'),
  keep_goal_simple: z.boolean().optional(),
  macro_targets: MacroTargetsSchema.nullable().optional(),
  display_name: z.string().trim().max(80).optional(),
});

export type ProfileInput = z.infer<typeof ProfileSchema>;

export const LocaleSchema = z.enum(['vi', 'en']).optional();

export const GeneratePlanSchema = z.object({
  budget_vnd: z.number().int().min(100000, 'Ngân sách tuần tối thiểu 100.000đ').optional(),
  /** Hồ sơ gửi trực tiếp cho phiên dùng thử (ephemeral) — chạy AI thật nhưng không lưu DB. */
  profile: ProfileSchema.optional(),
  ephemeral: z.boolean().optional(),
  /** Ngày nấu thật, chọn tự do (không cần liên tiếp), tối đa 7 */
  cook_dates: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày nấu phải có dạng YYYY-MM-DD'))
    .min(1)
    .max(7, 'Chọn tối đa 7 ngày nấu')
    .optional(),
  locale: LocaleSchema,
});

export const SwapSchema = z.object({
  plan_id: z.string().uuid(),
  day: z.number().int().min(1).max(7),
  meal: z.enum(MEALS),
  locale: LocaleSchema,
});

export const RatingSchema = z.object({
  recipe_id: z.string().min(1),
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
  reasons: z.array(z.string().trim().max(200)).max(20).optional(), // lý do chọn nhanh trên FE
});

export const CartFromPlanSchema = z
  .object({
    plan_id: z.string().uuid().optional(),
    store: z.enum(['coop', 'go']).optional(),
    /**
     * Tài khoản dùng thử (thực đơn ephemeral, không lưu DB): gửi kèm danh sách món để server tính giỏ
     * từ giá siêu thị thật mà không đọc/ghi dữ liệu người dùng. Giới hạn kích thước để tránh lạm dụng.
     */
    plan: z
      .object({
        plan_id: z.string().uuid().optional(),
        meals: z
          .array(z.object({ recipe_id: z.string().uuid(), servings: z.number().positive().max(20) }))
          .min(1)
          .max(21),
      })
      .optional(),
    pantry_items: z.array(z.string().trim().min(1).max(60)).max(100).optional(),
  })
  .refine((v) => !!v.plan_id || !!v.plan, { message: 'Cần plan_id hoặc plan.' });

export const SavingsTransferSchema = z.object({
  amount_vnd: z.number().int('Số tiền phải là số nguyên').min(1000, 'Số tiền chuyển tối thiểu 1.000đ'),
});

export const CreateOrderSchema = z.object({
  plan_id: z.string().uuid(),
  store: z.enum(['coop', 'go'], { message: 'Chỉ hỗ trợ Co.op hoặc GO!' }),
  // Món người dùng bỏ tick ở màn giỏ hàng (món đã có ở nhà bị bỏ sẵn).
  exclude_ingredient_ids: z.array(z.string()).max(200).optional(),
});

const EmailSchema = z.string().trim().toLowerCase().email('Email chưa đúng định dạng').max(254);

export const RegisterSchema = z.object({
  full_name: z.string().trim().min(2, 'Họ và tên cần ít nhất 2 ký tự').max(80),
  email: EmailSchema,
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự').max(72, 'Mật khẩu tối đa 72 ký tự'),
  remember: z.boolean().default(true),
});

export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(72),
  remember: z.boolean().default(true),
});
