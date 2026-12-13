import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { SB_URL, SB_KEY } from '../config.js';

export function createClient() {
  const cookieStore = cookies();
  return createServerClient(SB_URL, SB_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Dipanggil dari Server Component; middleware yang menangani refresh cookie.
        }
      },
    },
  });
}
