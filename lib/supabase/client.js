'use client';

import { createBrowserClient } from '@supabase/ssr';
import { SB_URL, SB_KEY } from '@/lib/config';

export function createClient() {
  return createBrowserClient(SB_URL, SB_KEY);
}
