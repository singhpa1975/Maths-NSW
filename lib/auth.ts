import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from './supabase/server';
import type { Profile, Role } from './types';

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.from('profiles').select('id, full_name, email, role').eq('id', auth.user.id).single();
  return (data as Profile) ?? null;
});

/** Returns the signed-in profile, or sends the person to sign in / their own home page. */
export async function requireRole(...roles: Role[]) {
  const me = await getProfile();
  if (!me) redirect('/login');
  if (roles.length && !roles.includes(me.role)) redirect(homeFor(me.role));
  return me;
}

export const homeFor = (r: Role) => (r === 'admin' ? '/admin' : r === 'teacher' ? '/teacher' : '/student');
