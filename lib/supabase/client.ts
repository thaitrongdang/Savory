'use client';

import { createBrowserClient } from '@supabase/ssr';

/** Supabase client cho component phía trình duyệt (dùng anon key, chịu RLS). */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
