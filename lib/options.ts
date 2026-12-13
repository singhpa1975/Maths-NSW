import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { topicLabel } from './util';

export type TopicOption = { id: string; label: string; course: string };
export type LessonOption = { id: string; title: string; topic_id: string };

/** Every topic, labelled with its course, for pickers. */
export async function topicOptions(sb: SupabaseClient): Promise<TopicOption[]> {
  const [{ data: cs }, { data: ts }] = await Promise.all([
    sb.from('courses').select('id, name, years, position').order('position'),
    sb.from('topics').select('id, course_id, code, name, position').order('position'),
  ]);
  return (cs ?? []).flatMap((c) =>
    (ts ?? []).filter((t) => t.course_id === c.id).map((t) => ({ id: t.id, label: topicLabel(t), course: `${c.years} · ${c.name}` })),
  );
}

export async function lessonOptions(sb: SupabaseClient): Promise<LessonOption[]> {
  const { data } = await sb.from('lessons').select('id, title, topic_id').order('position').order('created_at');
  return (data ?? []) as LessonOption[];
}
