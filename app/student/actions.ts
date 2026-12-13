'use server';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export async function answerQuestion(questionId: string, assignmentId: string | null, value: string) {
  await requireRole('student');
  const sb = await createClient();
  const { error } = await sb.rpc('submit_answer', { p_question: questionId, p_assignment: assignmentId, p_value: value });
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  return { ok: 'Saved.' };
}

export async function submitWritten(questionId: string, assignmentId: string, path: string) {
  await requireRole('student');
  const sb = await createClient();
  const { error } = await sb.rpc('submit_written', { p_question: questionId, p_assignment: assignmentId, p_path: path });
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  return { ok: 'Submitted to your teacher for marking.' };
}
