import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PageHead } from '@/components/ui';
import { QuestionEditor } from '@/components/QuestionEditor';
import { ActionForm, Submit } from '@/components/ActionForm';
import { lessonOptions, topicOptions } from '@/lib/options';
import { deleteQuestion, saveQuestion } from '../../../actions';
import type { Question, QuestionKey } from '@/lib/types';

export default async function EditQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ back?: string }> }) {
  const { id } = await params;
  const { back } = await searchParams;
  const sb = await createClient();
  const [{ data: q }, { data: k }, topics, lessons] = await Promise.all([
    sb.from('questions').select('*').eq('id', id).maybeSingle(),
    sb.from('question_keys').select('*').eq('question_id', id).maybeSingle(),
    topicOptions(sb), lessonOptions(sb),
  ]);
  if (!q) notFound();
  const ret = back?.startsWith('/') ? back : q.lesson_id ? `/learn/lesson/${q.lesson_id}` : '/admin/questions';
  return (
    <>
      <PageHead kicker="Question bank" title="Edit question">Changes apply everywhere this question is used, including work already set.</PageHead>
      <div className="card">
        <QuestionEditor q={q as Question} k={(k as QuestionKey) ?? null} topics={topics} lessons={lessons} topicId={q.topic_id} lessonId={q.lesson_id ?? ''} back={ret} save={saveQuestion.bind(null, id)} />
        <ActionForm action={deleteQuestion.bind(null, id)} style={{ marginTop: 18 }}>
          <Submit className="btn danger" confirm="Delete this question? Students' answers to it are deleted too.">Delete question</Submit>
        </ActionForm>
      </div>
    </>
  );
}
