import 'server-only';
import { createClient } from './supabase/server';
import { loadClassData } from './progress';
import type { Klass, Profile } from './types';

export async function myWork(me: Profile) {
  const sb = await createClient();
  const { data: cs } = await sb.from('class_students').select('class_id').eq('student_id', me.id);
  const ids = (cs ?? []).map((c) => c.class_id);
  const { data: cls } = ids.length ? await sb.from('classes').select('*').in('id', ids) : { data: [] };
  const classes = (cls ?? []) as Klass[];
  const d = await loadClassData(sb, classes);
  d.responses = d.responses.filter((r) => r.student_id === me.id);
  return { sb, classes, d };
}
