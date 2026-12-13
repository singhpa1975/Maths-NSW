import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Crumbs } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { deleteCourse, saveCourse, saveTopic } from '@/app/admin/actions';
import { GROUPS } from '@/lib/util';
import type { Course, Topic } from '@/lib/types';

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireRole();
  const sb = await createClient();
  const { data: c } = await sb.from('courses').select('*').eq('id', id).maybeSingle();
  if (!c) notFound();
  const course = c as Course;
  const { data: ts } = await sb.from('topics').select('*').eq('course_id', id).order('position');
  const topics = (ts ?? []) as Topic[];
  const tids = topics.map((t) => t.id);
  const [{ data: ls }, { data: qs }] = tids.length
    ? await Promise.all([sb.from('lessons').select('topic_id').in('topic_id', tids), sb.from('questions').select('topic_id').in('topic_id', tids)])
    : [{ data: [] }, { data: [] }];
  const count = (rows: { topic_id: string }[] | null, t: string) => (rows ?? []).filter((r) => r.topic_id === t).length;
  const admin = me.role === 'admin';
  return (
    <>
      <Crumbs items={[['All courses', '/learn'], [`${course.years} · ${course.name}`]]} />
      <h1>{course.name}</h1>
      <p className="mut">{course.years} · {topics.length} topics</p>
      {admin && (
        <details className="edit" style={{ marginBottom: 20 }}>
          <summary>Edit course details</summary>
          <ActionForm action={saveCourse.bind(null, course.id)} className="form">
            <label className="f">Course name<input name="name" defaultValue={course.name} required /></label>
            <label className="f">Years<input name="years" defaultValue={course.years} required /></label>
            <label className="f">Group<select name="grp" defaultValue={course.grp}>{[...new Set([...GROUPS, course.grp])].map((g) => <option key={g}>{g}</option>)}</select></label>
            <label className="f">Order<input name="position" type="number" defaultValue={course.position} /></label>
            <div className="row wide"><Submit>Save course</Submit></div>
          </ActionForm>
          <ActionForm action={deleteCourse.bind(null, course.id)} style={{ marginTop: 12 }}>
            <Submit className="btn danger" confirm={`Delete ${course.name} with all its topics, lessons and questions? This cannot be undone.`}>Delete course</Submit>
          </ActionForm>
        </details>
      )}
      <div className="grid">
        {topics.map((t) => {
          const l = count(ls, t.id), q = count(qs, t.id);
          return (
            <Link key={t.id} href={`/learn/topic/${t.id}`} className="card">
              <p className="pill" style={{ marginBottom: 8 }}>{t.code || 'Focus area'}</p>
              <h3>{t.name}</h3>
              <p className="mut small" style={{ margin: 0 }}>{l ? `${l} lesson${l > 1 ? 's' : ''}` : 'No lessons yet'}{admin ? ` · ${q} question${q === 1 ? '' : 's'}` : ''}</p>
            </Link>
          );
        })}
      </div>
      {admin && (
        <div className="card sec">
          <h2>Add a topic</h2>
          <ActionForm action={saveTopic.bind(null, course.id, null)} className="form" reset>
            <label className="f">Code <span>optional, e.g. MA-C1</span><input name="code" /></label>
            <label className="f">Topic name<input name="name" required /></label>
            <label className="f">Order<input name="position" type="number" defaultValue={topics.length} /></label>
            <div style={{ alignSelf: 'end' }}><Submit>Add topic</Submit></div>
          </ActionForm>
        </div>
      )}
    </>
  );
}
