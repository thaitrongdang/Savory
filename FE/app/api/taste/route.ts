import { getTasteProfile } from '../_lib/ai';
import { requireUser } from '../_lib/auth';
import { handle, json } from '../_lib/http';

/** GET /api/taste → { summary, liked_tags, disliked_tags } */
export const GET = handle(async () => {
  const { user } = await requireUser();
  return json(await getTasteProfile(user.id));
});
