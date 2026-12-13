import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Crumbs, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { deleteTopic, saveTopic } from '@/app/admin/actions';
import { topicLabel } from '@/lib/util';
import type { Course, Lesson, Topic } from '@/lib/types';

export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireRole();
  const sb = await createClient();
  const { data: t } = await sb.from('topics').select('*, courses(*)').eq('id', id).maybeSingle();
  if (!t) notFound();
  const topic = t as Topic & { courses: Course };
  const [{ data: ls }, { data: qs }] = await Promise.all([
    sb.from('lessons').select('*').eq('topic_id', id).order('position').order('created_at'),
    sb.from('questions').select('id, lesson_id').eq('topic_id', id),
  ]);
  const lessons = (ls ?? []) as Lesson[];
  const admin = me.role === 'admin';
  const loose = (qs ?? []).filter((q) => !q.lesson_id).length;
  return (
    <>
      <Crumbs items={[['All courses', '/learn'], [`${topic.courses.years} · ${topic.courses.name}`, `/learn/course/${topic.course_id}`], [topicLabel(topic)]]} />
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1>{topicLabel(topic)}</h1>
          <p className="mut">{lessons.length} lesson{lessons.length === 1 ? '' : 's'} · {(qs ?? []).length} question{(qs ?? []).length === 1 ? '' : 's'}{loose ? ` (${loose} not in a lesson)` : ''}</p>
        </div>
        {admin && (
          <div className="row">
            <Link className="btn" href={`/admin/lessons/new?topic=${id}`}>Add lesson</Link>
            <Link className="btn ghost" href={`/admin/questions/new?topic=${id}`}>Add question</Link>
            <Link className="btn quiet" href={`/admin/questions?topic=${id}`}>See questions</Link>
          </div>
        )}
      </div>
      {admin && (
        <details className="edit" style={{ marginBottom: 20 }}>
          <summary>Edit topic details</summary>
          <ActionForm action={saveTopic.bind(null, topic.course_id, topic.id)} className="form">
            <label className="f">Code<input name="code" defaultValue={topic.code} /></label>
            <label className="f">Topic name<input name="name" defaultValue={topic.name} required /></label>
            <label className="f">Order<input name="position" type="number" defaultValue={topic.position} /></label>
            <div style={{ alignSelf: 'end' }}><Submit>Save topic</Submit></div>
          </ActionForm>
          <ActionForm action={deleteTopic.bind(null, topic.id, topic.course_id)} style={{ marginTop: 12 }}>
            <Submit className="btn danger" confirm={`Delete “${topic.name}” with all its lessons and questions?`}>Delete topic</Submit>
          </ActionForm>
        </details>
      )}
      <div className="grid">
        {lessons.map((l) => {
          const n = (qs ?? []).filter((q) => q.lesson_id === l.id).length;
          return (
            <Link key={l.id} href={`/learn/lesson/${l.id}`} className="card">
              <h3>{l.title}</h3>
              <p className="mut small" style={{ margin: 0 }}>{n} question{n === 1 ? '' : 's'}{l.video_url || l.video_path ? ' · video' : ''}</p>
            </Link>
          );
        })}
      </div>
      {!lessons.length && <Empty>No lessons in this topic yet.{admin ? ' Use Add lesson to write the first one.' : ' Your administrator adds lessons here.'}</Empty>}
    </>
  );
}
