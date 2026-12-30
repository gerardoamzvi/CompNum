import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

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

export const currentUser = cache(async () => {
  if (!authConfigured()) return null;
  const client = await authClient();
  const { data } = await client.auth.getUser();
  return data.user;
});

export async function requireUserWhenConfigured() {
  const user = await currentUser();
  if (authConfigured() && !user) redirect('/compte');
  return user;
}

export function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase doit être configuré côté serveur.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function adminAccess() {
  const user = await currentUser();
  if (!user || !process.env.SUPABASE_SECRET_KEY) return null;
  const client = database();
  const { data } = await client.from('compnum_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return data ? { user, client } : null;
}
