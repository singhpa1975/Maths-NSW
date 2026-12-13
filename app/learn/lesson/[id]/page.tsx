import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Crumbs } from '@/components/ui';
import { LessonView } from '@/components/LessonView';
import { topicLabel } from '@/lib/util';
import type { Course, Lesson, Question, QuestionKey, Response, Topic } from '@/lib/types';

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireRole();
  const sb = await createClient();
  const { data: l } = await sb.from('lessons').select('*, topics(*, courses(*))').eq('id', id).maybeSingle();
  if (!l) notFound();
  const lesson = l as Lesson & { topics: Topic & { courses: Course } };
  const { data: qs } = await sb.from('questions').select('*').eq('lesson_id', id).order('position').order('created_at');
  const questions = (qs ?? []) as Question[];
  let keys: QuestionKey[] = [];
  let responses: Response[] = [];
  if (me.role !== 'student' && questions.length) {
    const { data } = await sb.from('question_keys').select('*').in('question_id', questions.map((q) => q.id));
    keys = (data ?? []) as QuestionKey[];
  }
  if (me.role === 'student' && questions.length) {
    const { data } = await sb.from('responses').select('*').eq('student_id', me.id).is('assignment_id', null).in('question_id', questions.map((q) => q.id));
    responses = (data ?? []) as Response[];
  }
  const t = lesson.topics;
  return (
    <>
      <Crumbs items={[['All courses', '/learn'], [t.courses.name, `/learn/course/${t.course_id}`], [topicLabel(t), `/learn/topic/${t.id}`], [lesson.title]]} />
      <LessonView role={me.role} lesson={lesson} topic={t} course={t.courses} questions={questions} keys={keys} responses={responses} assignment={null} imageUrls={{}} />
    </>
  );
}
