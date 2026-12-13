import 'server-only';
import { createClient } from './supabase/server';
import type { Klass, Profile } from './types';

export async function myClasses(me: Profile) {
  const sb = await createClient();
  const { data } = await sb.from('classes').select('*').eq('teacher_id', me.id).order('name');
  return { sb, classes: (data ?? []) as Klass[] };
}

export async function names(sb: Awaited<ReturnType<typeof createClient>>, ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const { data } = await sb.from('profiles').select('id, full_name').in('id', [...new Set(ids)]);
  return new Map((data ?? []).map((p) => [p.id, p.full_name as string]));
}
