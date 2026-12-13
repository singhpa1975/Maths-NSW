'use server';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { str } from '@/lib/form';
import type { ActionState } from '@/components/ActionForm';

type S = ActionState;
const ok = (msg: string): S => { revalidatePath('/', 'layout'); return { ok: msg }; };

export async function createAssignment(_: S, fd: FormData): Promise<S> {
  const me = await requireRole('teacher', 'admin');
  const sb = await createClient();
  const row = { class_id: str(fd, 'class_id'), lesson_id: str(fd, 'lesson_id') || null, title: str(fd, 'title'), kind: str(fd, 'kind') === 'assessment' ? 'assessment' : 'activity', due: str(fd, 'due'), created_by: me.id };
  const qids = fd.getAll('q').map(String);
  if (!row.class_id) return { error: 'Choose a class.' };
  if (!row.title || !row.due) return { error: 'Give the work a title and due date.' };
  if (!qids.length) return { error: 'Tick at least one question.' };
  const { data, error } = await sb.from('assignments').insert(row).select('id').single();
  if (error) return { error: error.message };
  const { error: e2 } = await sb.from('assignment_questions').insert(qids.map((question_id, position) => ({ assignment_id: data.id, question_id, position })));
  if (e2) { await sb.from('assignments').delete().eq('id', data.id); return { error: e2.message }; }
  return ok(`“${row.title}” is set. Students see it on their My work page.`);
}

export async function updateDue(id: string, _: S, fd: FormData): Promise<S> {
  await requireRole('teacher', 'admin');
  const sb = await createClient();
  const { error } = await sb.from('assignments').update({ due: str(fd, 'due') }).eq('id', id);
  return error ? { error: error.message } : ok('Due date changed.');
}

export async function deleteAssignment(id: string): Promise<S> {
  await requireRole('teacher', 'admin');
  const sb = await createClient();
  const { error } = await sb.from('assignments').delete().eq('id', id);
  return error ? { error: error.message } : ok('Removed.');
}

export async function markResponse(id: string, _: S, fd: FormData): Promise<S> {
  await requireRole('teacher', 'admin');
  const sb = await createClient();
  const mark = Number(fd.get('mark'));
  if (fd.get('mark') === '' || !Number.isFinite(mark)) return { error: 'Enter a mark.' };
  const { error } = await sb.rpc('mark_response', { p_response: id, p_mark: mark, p_feedback: str(fd, 'feedback') });
  return error ? { error: error.message } : ok('Mark and feedback sent.');
}

export async function sendComment(studentId: string, _: S, fd: FormData): Promise<S> {
  const me = await requireRole('teacher', 'admin');
  const sb = await createClient();
  const body = str(fd, 'body');
  if (!body) return { error: 'Write a message first.' };
  const { error } = await sb.from('comments').insert({ student_id: studentId, teacher_id: me.id, body });
  return error ? { error: error.message } : ok('Message sent.');
}
