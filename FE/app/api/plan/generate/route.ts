import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateWeeklyPlan, type PlanProgressEvent } from '../../_lib/ai';
import { isDemoUser, requireUser } from '../../_lib/auth';
import { ApiError, errorResponse, handle, json, readJson } from '../../_lib/http';
import { requireProfile } from '../../_lib/profile';
import { enforceRateLimit } from '../../_lib/rate-limit';
import { GeneratePlanSchema } from '../../_lib/schemas';
import { currentWeekStart } from '../../_lib/week';

export const maxDuration = 60;

const EPHEMERAL_USER_ID = '00000000-0000-0000-0000-000000000000';

/**
 * POST /api/plan/generate  { budget_vnd?, profile?, ephemeral? } → WeeklyPlan
 * - Tài khoản thật: profile từ DB → generateWeeklyPlan() → lưu meal_plans (active, plan cũ → done)
 *   + wallet_ledger 'budget' cho tuần (trong 1 transaction, hàm SQL activate_plan).
 * - Tài khoản dùng thử (`ephemeral: true` + `profile`): chạy đúng luồng Savory AI thật
 *   (guard → retrieve → ai → budget), nhưng KHÔNG đọc/ghi Supabase để mọi máy đều bắt đầu mới hoàn toàn.
 *
 * Gửi kèm `Accept: application/x-ndjson` → trả từng dòng JSON theo thời gian thực:
 *   {"type":"step","step":"guard|retrieve|ai|budget|save","status":"start|done","ms":<từ lúc bắt đầu>}
 *   ... rồi {"type":"result","plan":{...}} hoặc {"type":"error","error":{code,message}}.
 * Màn chờ của app dùng các mốc này để chạy đồng hồ và sáng/tối từng bước đúng với server.
 */
export const POST = handle(async (req: Request) => {
  const { budget_vnd, locale, cook_dates, profile: inlineProfile, ephemeral } = GeneratePlanSchema.parse(
    await readJson(req),
  );
  // Ngày nấu tự do: plan đánh số ngày 1..n theo thứ tự các ngày đã chọn.
  const cookDates = cook_dates ? [...new Set(cook_dates)].sort() : undefined;

  const isEphemeral = Boolean(ephemeral && inlineProfile);
  let userId = EPHEMERAL_USER_ID;
  let savedProfile: Awaited<ReturnType<typeof requireProfile>>;

  if (isEphemeral && inlineProfile) {
    savedProfile = {
      ...inlineProfile,
      days: inlineProfile.days as Array<1 | 2 | 3 | 4 | 5 | 6 | 7> | undefined,
    };
  } else {
    const { supabase, user } = await requireUser();
    userId = user.id;
    await enforceRateLimit(user.id, 'ai_plan', { limit: isDemoUser(user.email) ? 60 : 10 });
    savedProfile = await requireProfile(supabase, user.id);
  }

  const profile = cookDates
    ? { ...savedProfile, days: cookDates.map((_, i) => (i + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7) }
    : savedProfile;
  const budget = budget_vnd ?? profile.weekly_budget_vnd;

  const run = async (onProgress: (e: PlanProgressEvent) => void) => {
    const started = Date.now();
    let plan;
    try {
      plan = await generateWeeklyPlan(userId, profile, budget, locale, { onProgress });
    } catch (err) {
      console.error('[plan/generate] AI lỗi', err);
      throw new ApiError(502, 'AI_FAILED', 'AI đang bận, chưa tạo được thực đơn. Vui lòng thử lại sau giây lát.');
    }
    console.info(`[plan/generate] user=${userId} ephemeral=${isEphemeral} ${Date.now() - started}ms meals=${plan.meals.length}`);

    onProgress({ step: 'save', status: 'start' });
    const weekStart = plan.week_start || currentWeekStart();
    if (isEphemeral) {
      onProgress({ step: 'save', status: 'done' });
      return {
        ...plan,
        plan_id: plan.plan_id || randomUUID(),
        week_start: weekStart,
        budget_vnd: budget,
        ...(cookDates ? { cook_dates: cookDates } : {}),
      };
    }

    const { data: planId, error } = await createAdminClient().rpc('activate_plan', {
      p_user: userId,
      p_week_start: weekStart,
      p_budget: budget,
      p_est_cost: plan.est_cost_vnd,
      p_plan: { ...plan, week_start: weekStart, budget_vnd: budget, ...(cookDates ? { cook_dates: cookDates } : {}) },
    });
    if (error) throw error;
    onProgress({ step: 'save', status: 'done' });
    return { ...plan, plan_id: planId as string, week_start: weekStart, budget_vnd: budget, ...(cookDates ? { cook_dates: cookDates } : {}) };
  };

  if (!(req.headers.get('accept') ?? '').includes('application/x-ndjson')) {
    return json(await run(() => {}));
  }

  const t0 = Date.now();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
      try {
        const plan = await run((e) => send({ type: 'step', ...e, ms: Date.now() - t0 }));
        send({ type: 'result', plan });
      } catch (err) {
        // Dùng chung cách đổi lỗi → {error:{code,message}} tiếng Việt như các route khác.
        const body = (await errorResponse(err).json()) as { error: { code: string; message: string } };
        send({ type: 'error', error: body.error });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  });
});
