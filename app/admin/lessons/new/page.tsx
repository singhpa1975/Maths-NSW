import { createClient } from '@/lib/supabase/server';
import { PageHead } from '@/components/ui';
import { LessonEditor } from '@/components/LessonEditor';
import { topicOptions } from '@/lib/options';
import { saveLesson } from '../../actions';

export default async function NewLesson({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const topics = await topicOptions(await createClient());
  return (
    <>
      <PageHead kicker="Courses and content" title="New lesson">Write the lesson, add a video, then add questions from the lesson page.</PageHead>
      <div className="card"><LessonEditor lesson={null} topics={topics} topicId={topic ?? ''} save={saveLesson.bind(null, null)} /></div>
    </>
  );
}
