import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

export function authConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function authClient() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: entries => {
        try {
          for (const { name, value, options } of entries) jar.set(name, value, options);
        } catch {
          // Server Components cannot write cookies.
        }
      },
    },
  });
}

export async function currentUser() {
  if (!authConfigured()) return null;
  const client = await authClient();
  const { data } = await client.auth.getUser();
  return data.user;
}

export function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase doit être configuré côté serveur.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
