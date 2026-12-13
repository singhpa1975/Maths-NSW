import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signedUrls } from '@/lib/signed';
import { Crumbs, Empty } from '@/components/ui';
import { LessonView } from '@/components/LessonView';
import { StudentQuestion } from '@/components/StudentQuestion';
import type { Assignment, Course, Lesson, Question, Response, Topic } from '@/lib/types';

export default async function Work({ params }: { params: Promise<{ aid: string }> }) {
  const { aid } = await params;
  const me = await requireRole('student');
  const sb = await createClient();
  const { data: a } = await sb.from('assignments').select('*').eq('id', aid).maybeSingle();
  if (!a) notFound();
  const assignment = a as Assignment;
  const { data: aq } = await sb.from('assignment_questions').select('question_id').eq('assignment_id', aid).order('position');
  const ids = (aq ?? []).map((x) => x.question_id);
  const [{ data: qs }, { data: rs }, { data: l }] = await Promise.all([
    ids.length ? sb.from('questions').select('*').in('id', ids) : Promise.resolve({ data: [] }),
    sb.from('responses').select('*').eq('assignment_id', aid).eq('student_id', me.id),
    assignment.lesson_id ? sb.from('lessons').select('*, topics(*, courses(*))').eq('id', assignment.lesson_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const questions = ids.map((id) => (qs ?? []).find((q) => q.id === id)).filter(Boolean) as Question[];
  const responses = (rs ?? []) as Response[];
  const urls = await signedUrls(sb, responses.map((r) => r.image_path));
  const imageUrls = Object.fromEntries(responses.filter((r) => r.image_path).map((r) => [r.question_id, urls.get(r.image_path!) ?? '']));
  const lesson = l as (Lesson & { topics: Topic & { courses: Course } }) | null;
  return (
    <>
      <Crumbs items={[['My work', '/student'], [assignment.title]]} />
      {lesson ? (
        <LessonView role="student" lesson={lesson} topic={lesson.topics} course={lesson.topics.courses} questions={questions} keys={[]} responses={responses} assignment={assignment} imageUrls={imageUrls} />
      ) : (
        <>
          <h1>{assignment.title}</h1>
          <div className="stack" style={{ maxWidth: 720 }}>
            {questions.map((q, i) => (
              <StudentQuestion key={q.id} q={q} n={i + 1} assignmentId={aid} imageUrl={imageUrls[q.id] ?? ''} resp={responses.find((r) => r.question_id === q.id) ?? null}
                locked={assignment.kind === 'assessment' && responses.some((r) => r.question_id === q.id && (q.type !== 'written' || r.status === 'marked'))} />
            ))}
            {!questions.length && <Empty>No questions in this work.</Empty>}
          </div>
        </>
      )}
    </>
  );
}
