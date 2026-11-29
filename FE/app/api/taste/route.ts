import type { NextRequest } from 'next/server';
import { getTasteProfile } from '../_lib/ai';
import { requireUser } from '../_lib/auth';
import { handle, json } from '../_lib/http';

/** GET /api/taste?locale=vi|en → { summary, liked_tags, disliked_tags, ... } */
export const GET = handle(async (req: NextRequest) => {
  const { user } = await requireUser();
  const locale = req.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'vi';
  return json(await getTasteProfile(user.id, locale));
});
