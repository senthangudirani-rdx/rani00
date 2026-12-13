import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { isAdministrator } from './admin-role';

export async function serverSupabase() {
  // Auth reads session expiry timestamps and must run only for a real request.
  await connection();
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        // Proxy refreshes sessions before Server Components render.
        try { for (const { name, value, options } of values) jar.set(name, value, options); }
        catch { /* Cookie writes are unavailable during Server Component rendering. */ }
      },
    },
  });
}

export async function requireAdministrator() {
  const db = await serverSupabase();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user || !isAdministrator(user.id)) redirect('/login');
  return db;
}
