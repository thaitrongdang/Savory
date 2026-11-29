import { ensureDietaryTermsCompiled } from '@/lib/ai/dietary-compiler';
import { requireUser } from '../_lib/auth';
import { errors, handle, json, readJson } from '../_lib/http';
import { getProfile } from '../_lib/profile';
import { ProfileSchema } from '../_lib/schemas';

/** GET /api/profile → Profile (404 nếu chưa onboarding) */
export const GET = handle(async () => {
  const { supabase, user } = await requireUser();
  const profile = await getProfile(supabase, user.id);
  if (!profile) throw errors.notFound('hồ sơ');
  return json(profile);
});

/** POST /api/profile (body: Profile) → { ok: true } */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const input = ProfileSchema.parse(await readJson(req));
  const [{ error }] = await Promise.all([
    supabase
      .from('profiles')
      .upsert({ id: user.id, ...input, updated_at: new Date().toISOString() }, { onConflict: 'id' }),
    ensureDietaryTermsCompiled([...(input.allergies ?? []), ...(input.dislikes ?? [])]),
  ]);
  if (error) throw error;
  return json({ ok: true });
});
