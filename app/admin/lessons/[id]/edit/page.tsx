import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PageHead } from '@/components/ui';
import { LessonEditor } from '@/components/LessonEditor';
import { topicOptions } from '@/lib/options';
import { deleteLesson, saveLesson } from '../../../actions';
import type { Lesson } from '@/lib/types';

export default async function EditLesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data } = await sb.from('lessons').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const topics = await topicOptions(sb);
  return (
    <>
      <PageHead kicker="Courses and content" title={`Edit: ${data.title}`}><Link href={`/learn/lesson/${id}`}>Back to the lesson</Link></PageHead>
      <div className="card"><LessonEditor lesson={data as Lesson} topics={topics} topicId={data.topic_id} save={saveLesson.bind(null, id)} remove={deleteLesson.bind(null, id)} /></div>
    </>
  );
}
