import { createClient } from '@/lib/supabase/server';
import { PageHead } from '@/components/ui';
import { QuestionEditor } from '@/components/QuestionEditor';
import { lessonOptions, topicOptions } from '@/lib/options';
import { saveQuestion } from '../../actions';

export default async function NewQuestion({ searchParams }: { searchParams: Promise<{ topic?: string; lesson?: string }> }) {
  const sp = await searchParams;
  const sb = await createClient();
  const [topics, lessons] = await Promise.all([topicOptions(sb), lessonOptions(sb)]);
  const lesson = lessons.find((l) => l.id === sp.lesson);
  const topicId = lesson?.topic_id ?? sp.topic ?? '';
  const back = lesson ? `/learn/lesson/${lesson.id}` : topicId ? `/admin/questions?topic=${topicId}` : '/admin/questions';
  return (
    <>
      <PageHead kicker="Question bank" title="New question">{lesson ? `Adding to “${lesson.title}”.` : 'Choose a topic, and a lesson if students should see it there.'}</PageHead>
      <div className="card"><QuestionEditor q={null} k={null} topics={topics} lessons={lessons} topicId={topicId} lessonId={lesson?.id ?? ''} back={back} save={saveQuestion.bind(null, null)} /></div>
    </>
  );
}
