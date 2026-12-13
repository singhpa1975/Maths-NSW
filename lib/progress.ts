import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Assignment, Klass, Response } from './types';
import { score, type Score } from './stats';

export type ClassData = {
  assignments: Assignment[];
  qids: Map<string, string[]>;
  marks: Map<string, { marks: number }>;
  responses: Response[];
  students: Map<string, string[]>;
};

/** Loads everything needed to work out marks and completion for some classes. */
export async function loadClassData(sb: SupabaseClient, classes: Klass[]): Promise<ClassData> {
  const ids = classes.map((c) => c.id);
  const empty: ClassData = { assignments: [], qids: new Map(), marks: new Map(), responses: [], students: new Map(ids.map((i) => [i, []])) };
  if (!ids.length) return empty;
  const [{ data: as }, { data: cs }] = await Promise.all([
    sb.from('assignments').select('*').in('class_id', ids).order('due'),
    sb.from('class_students').select('class_id, student_id').in('class_id', ids),
  ]);
  for (const r of cs ?? []) empty.students.get(r.class_id)?.push(r.student_id);
  empty.assignments = (as ?? []) as Assignment[];
  const aids = empty.assignments.map((a) => a.id);
  if (!aids.length) return empty;
  const [{ data: aq }, { data: rs }] = await Promise.all([
    sb.from('assignment_questions').select('assignment_id, question_id, position').in('assignment_id', aids).order('position'),
    sb.from('responses').select('*').in('assignment_id', aids),
  ]);
  for (const r of aq ?? []) {
    if (!empty.qids.has(r.assignment_id)) empty.qids.set(r.assignment_id, []);
    empty.qids.get(r.assignment_id)!.push(r.question_id);
  }
  const qIds = [...new Set((aq ?? []).map((r) => r.question_id))];
  if (qIds.length) {
    const { data: qs } = await sb.from('questions').select('id, marks').in('id', qIds);
    for (const q of qs ?? []) empty.marks.set(q.id, { marks: Number(q.marks) });
  }
  empty.responses = (rs ?? []) as Response[];
  return empty;
}

export function studentScore(d: ClassData, aid: string, sid: string): Score {
  return score(d.qids.get(aid) ?? [], d.marks, d.responses.filter((r) => r.assignment_id === aid && r.student_id === sid));
}

export function classSummary(d: ClassData, c: Klass) {
  const as = d.assignments.filter((a) => a.class_id === c.id);
  const studs = d.students.get(c.id) ?? [];
  let got = 0, mt = 0, done = 0, n = 0;
  for (const a of as) for (const s of studs) {
    const x = studentScore(d, a.id, s);
    got += x.got; mt += x.markedTot; done += x.done; n += x.n;
  }
  return { assignments: as, students: studs, avg: mt ? Math.round((got / mt) * 100) : null, comp: n ? Math.round((done / n) * 100) : 0 };
}
