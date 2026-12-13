'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { int, parseNumber, str } from '@/lib/form';
import type { ActionState } from '@/components/ActionForm';
import type { Role } from '@/lib/types';

type S = ActionState;
async function asAdmin() {
  const me = await requireRole('admin');
  return { me, sb: await createClient() };
}
const ok = (msg: string): S => { revalidatePath('/', 'layout'); return { ok: msg }; };
const ROLES: Role[] = ['admin', 'teacher', 'student'];

/* ---------- courses and topics ---------- */

export async function saveCourse(id: string | null, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const row = { name: str(fd, 'name'), years: str(fd, 'years'), grp: str(fd, 'grp') || 'Years 7–10', position: int(fd, 'position') };
  if (!row.name || !row.years) return { error: 'Give the course a name and the years it covers.' };
  const { error } = id ? await sb.from('courses').update(row).eq('id', id) : await sb.from('courses').insert(row);
  return error ? { error: error.message } : ok(id ? 'Course saved.' : 'Course created.');
}

export async function deleteCourse(id: string): Promise<S> {
  const { sb } = await asAdmin();
  const { error } = await sb.from('courses').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  redirect('/learn');
}

export async function saveTopic(courseId: string, id: string | null, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const row = { course_id: courseId, code: str(fd, 'code'), name: str(fd, 'name'), position: int(fd, 'position', 999) };
  if (!row.name) return { error: 'Give the topic a name.' };
  const { error } = id ? await sb.from('topics').update(row).eq('id', id) : await sb.from('topics').insert(row);
  return error ? { error: error.message } : ok(id ? 'Topic saved.' : 'Topic added.');
}

export async function deleteTopic(id: string, courseId: string): Promise<S> {
  const { sb } = await asAdmin();
  const { error } = await sb.from('topics').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  redirect(`/learn/course/${courseId}`);
}

/* ---------- lessons ---------- */

export async function saveLesson(id: string | null, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const row = {
    topic_id: str(fd, 'topic_id'), title: str(fd, 'title'), body: String(fd.get('body') ?? ''),
    video_url: str(fd, 'video_url'), video_path: str(fd, 'video_path'), image_path: str(fd, 'image_path'),
    position: int(fd, 'position'), updated_at: new Date().toISOString(),
  };
  if (!row.title || !row.topic_id) return { error: 'Give the lesson a title and choose its topic.' };
  if (row.video_url && !/^https?:\/\//i.test(row.video_url)) return { error: 'The video link must start with https://' };
  let lessonId = id;
  if (id) {
    const { error } = await sb.from('lessons').update(row).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await sb.from('lessons').insert(row).select('id').single();
    if (error) return { error: error.message };
    lessonId = data.id;
  }
  revalidatePath('/', 'layout');
  redirect(`/learn/lesson/${lessonId}`);
}

export async function deleteLesson(id: string): Promise<S> {
  const { sb } = await asAdmin();
  const { data: l } = await sb.from('lessons').select('topic_id, video_path, image_path').eq('id', id).single();
  const { error } = await sb.from('lessons').delete().eq('id', id);
  if (error) return { error: error.message };
  const files = [l?.video_path, l?.image_path].filter(Boolean) as string[];
  if (files.length) await sb.storage.from('lesson-media').remove(files);
  revalidatePath('/', 'layout');
  redirect(l ? `/learn/topic/${l.topic_id}` : '/learn');
}

/* ---------- questions ---------- */

export async function saveQuestion(id: string | null, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const type = str(fd, 'type');
  let options: string[] = [];
  try { options = JSON.parse(String(fd.get('options') || '[]')).map((o: unknown) => String(o).trim()).filter(Boolean); } catch {}
  const answer = str(fd, 'answer');
  const row = {
    topic_id: str(fd, 'topic_id'), lesson_id: str(fd, 'lesson_id') || null, type, prompt: str(fd, 'prompt'),
    options: type === 'mc' ? options : [], marks: Math.max(0.5, Number(fd.get('marks')) || 1), position: int(fd, 'position'),
    image_path: str(fd, 'image_path'),
  };
  if (row.image_path && !/^questions\/[\w-]+\.[a-z0-9]+$/i.test(row.image_path)) return { error: 'That image upload did not work. Please add it again.' };
  if (!['num', 'mc', 'written'].includes(type)) return { error: 'Choose a question type.' };
  if (!row.topic_id || (!row.prompt && !row.image_path)) return { error: 'Choose a topic, and write the question or add an image of it.' };
  if (type === 'num' && parseNumber(answer) === null) return { error: 'Give the correct answer as a number, for example -2, 0.75 or 3/4.' };
  if (type === 'mc') {
    const i = Number(answer);
    if (options.length < 2) return { error: 'Give at least two options.' };
    if (!Number.isInteger(i) || i < 0 || i >= options.length) return { error: 'Choose which option is correct.' };
  }
  let qid = id;
  if (id) {
    const { data: old } = await sb.from('questions').select('image_path').eq('id', id).maybeSingle();
    const { error } = await sb.from('questions').update(row).eq('id', id);
    if (error) return { error: error.message };
    if (old?.image_path && old.image_path !== row.image_path) await sb.storage.from('lesson-media').remove([old.image_path]);
  } else {
    const { data, error } = await sb.from('questions').insert(row).select('id').single();
    if (error) return { error: error.message };
    qid = data.id;
  }
  const { error } = await sb.from('question_keys').upsert({ question_id: qid, answer: type === 'written' ? '' : answer, solution: str(fd, 'solution') });
  if (error) return { error: error.message };
  revalidatePath('/', 'layout');
  const back = str(fd, 'back');
  if (fd.get('again')) return { ok: 'Question saved. Add the next one.' };
  redirect(back.startsWith('/') ? back : '/admin/questions');
}

export async function deleteQuestion(id: string): Promise<S> {
  const { sb } = await asAdmin();
  const { data: old } = await sb.from('questions').select('image_path').eq('id', id).maybeSingle();
  const { error } = await sb.from('questions').delete().eq('id', id);
  if (error) return { error: error.message };
  if (old?.image_path) await sb.storage.from('lesson-media').remove([old.image_path]);
  return ok('Question deleted.');
}

/* ---------- accounts ---------- */

async function enrolByName(sb: Awaited<ReturnType<typeof createClient>>, userId: string, role: Role, className: string) {
  if (!className) return;
  const { data: c } = await sb.from('classes').select('id').ilike('name', className).maybeSingle();
  if (!c) return `class “${className}” not found`;
  if (role === 'student') await sb.from('class_students').upsert({ class_id: c.id, student_id: userId });
  if (role === 'teacher') await sb.from('classes').update({ teacher_id: userId }).eq('id', c.id);
}

async function createOne(name: string, email: string, role: Role, password: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error || !data.user) return { error: error?.message || 'Could not create the account.' };
  const { error: e2 } = await admin.from('profiles').update({ full_name: name, email, role }).eq('id', data.user.id);
  return e2 ? { error: e2.message } : { id: data.user.id };
}

export async function createAccount(_: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const name = str(fd, 'name'), email = str(fd, 'email').toLowerCase(), role = str(fd, 'role') as Role, password = String(fd.get('password') || '');
  if (!name || !email) return { error: 'Enter a name and email.' };
  if (!ROLES.includes(role)) return { error: 'Choose a role.' };
  if (password.length < 8) return { error: 'Use a starting password of at least 8 characters.' };
  const r = await createOne(name, email, role, password);
  if (r.error) return { error: r.error };
  const warn = await enrolByName(sb, r.id!, role, str(fd, 'class'));
  return ok(`Account created for ${name}.${warn ? ' Note: ' + warn + '.' : ''} They can sign in with ${email} and the starting password.`);
}

export async function bulkCreate(_: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const password = String(fd.get('password') || '');
  if (password.length < 8) return { error: 'Use a starting password of at least 8 characters.' };
  const lines = String(fd.get('lines') || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { error: 'Paste at least one line.' };
  let made = 0;
  const problems: string[] = [];
  for (const line of lines) {
    const [name, email, roleRaw, className] = line.split(/[,\t]/).map((s) => (s ?? '').trim());
    const role = (roleRaw || 'student').toLowerCase() as Role;
    if (!name || !email || !email.includes('@')) { problems.push(`“${line}”: needs a name and an email`); continue; }
    if (!ROLES.includes(role)) { problems.push(`${email}: role must be student, teacher or admin`); continue; }
    const r = await createOne(name, email.toLowerCase(), role, password);
    if (r.error) { problems.push(`${email}: ${r.error}`); continue; }
    made++;
    const warn = await enrolByName(sb, r.id!, role, className || '');
    if (warn) problems.push(`${email}: ${warn}`);
  }
  revalidatePath('/', 'layout');
  return problems.length
    ? { error: `Created ${made} of ${lines.length}. Problems: ${problems.join('; ')}` }
    : { ok: `Created ${made} account${made === 1 ? '' : 's'}.` };
}

export async function updateAccount(id: string, _: S, fd: FormData): Promise<S> {
  const { sb, me } = await asAdmin();
  const role = str(fd, 'role') as Role, full_name = str(fd, 'name');
  if (!ROLES.includes(role) || !full_name) return { error: 'Enter a name and choose a role.' };
  if (id === me.id && role !== 'admin') return { error: 'You cannot remove your own administrator role.' };
  const { error } = await sb.from('profiles').update({ role, full_name }).eq('id', id);
  if (error) return { error: error.message };
  if (role !== 'student') await sb.from('class_students').delete().eq('student_id', id);
  if (role !== 'teacher' && role !== 'admin') await sb.from('classes').update({ teacher_id: null }).eq('teacher_id', id);
  return ok('Saved.');
}

export async function resetPassword(id: string, _: S, fd: FormData): Promise<S> {
  await asAdmin();
  const password = String(fd.get('password') || '');
  if (password.length < 8) return { error: 'Use at least 8 characters.' };
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  return error ? { error: error.message } : { ok: 'Password changed. Give the new password to the account holder.' };
}

export async function deleteAccount(id: string): Promise<S> {
  const { me } = await asAdmin();
  if (id === me.id) return { error: 'You cannot delete your own account.' };
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  return error ? { error: error.message } : ok('Account removed.');
}

/* ---------- classes ---------- */

export async function saveClass(id: string | null, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const row = { name: str(fd, 'name'), course_id: str(fd, 'course_id') || null, teacher_id: str(fd, 'teacher_id') || null };
  if (!row.name) return { error: 'Give the class a name.' };
  const { error } = id ? await sb.from('classes').update(row).eq('id', id) : await sb.from('classes').insert(row);
  return error ? { error: error.message } : ok(id ? 'Class saved.' : 'Class created.');
}

export async function deleteClass(id: string): Promise<S> {
  const { sb } = await asAdmin();
  const { error } = await sb.from('classes').delete().eq('id', id);
  return error ? { error: error.message } : ok('Class deleted.');
}

export async function enrol(classId: string, _: S, fd: FormData): Promise<S> {
  const { sb } = await asAdmin();
  const ids = fd.getAll('student_id').map(String).filter(Boolean);
  if (!ids.length) return { error: 'Choose at least one student.' };
  const { error } = await sb.from('class_students').upsert(ids.map((student_id) => ({ class_id: classId, student_id })));
  return error ? { error: error.message } : ok(`Added ${ids.length} student${ids.length > 1 ? 's' : ''}.`);
}

export async function unenrol(classId: string, studentId: string): Promise<S> {
  const { sb } = await asAdmin();
  const { error } = await sb.from('class_students').delete().eq('class_id', classId).eq('student_id', studentId);
  return error ? { error: error.message } : ok('Removed from class.');
}
