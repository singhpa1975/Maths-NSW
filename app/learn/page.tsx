import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Bar, PageHead } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { saveCourse } from '@/app/admin/actions';
import type { Course } from '@/lib/types';
import { GROUPS } from '@/lib/util';

export default async function Library() {
  const me = await requireRole();
  const sb = await createClient();
  const [{ data: courses }, { data: topics }, { data: lessons }] = await Promise.all([
    sb.from('courses').select('*').order('position'),
    sb.from('topics').select('id, course_id'),
    sb.from('lessons').select('topic_id'),
  ]);
  const withLessons = new Set((lessons ?? []).map((l) => l.topic_id));
  const cs = (courses ?? []) as Course[];
  const groups = [...new Set([...GROUPS, ...cs.map((c) => c.grp)])].filter((g) => cs.some((c) => c.grp === g));
  const admin = me.role === 'admin';
  return (
    <>
      <PageHead kicker="Years 7–12" title={admin ? 'Courses and content' : me.role === 'teacher' ? 'Teaching materials' : 'Lessons'}>
        {admin ? 'Open a course to add or edit its topics, lessons, videos and questions.' : me.role === 'teacher' ? 'Every lesson with its answers and worked solutions. Open one to assign it.' : 'Browse any course and practise. Work your teacher sets is on My work.'}
      </PageHead>
      {groups.map((g, gi) => (
        <section key={g} className={gi ? 'sec' : ''}>
          <h2>{g}</h2>
          <div className="grid">
            {cs.filter((c) => c.grp === g).map((c) => {
              const ts = (topics ?? []).filter((t) => t.course_id === c.id);
              const n = ts.filter((t) => withLessons.has(t.id)).length;
              return (
                <Link key={c.id} href={`/learn/course/${c.id}`} className="card">
                  <p className="mut small" style={{ margin: '0 0 4px' }}>{c.years}</p>
                  <h3>{c.name}</h3>
                  <p className="mut small">{ts.length} topics · {n} with lessons</p>
                  <Bar pct={ts.length ? Math.round((n / ts.length) * 100) : 0} />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {!cs.length && <div className="empty">No courses yet.{admin ? ' Create the first one below, or run the seed file to load the NSW courses.' : ''}</div>}
      {admin && (
        <div className="card sec">
          <h2>Create a course</h2>
          <ActionForm action={saveCourse.bind(null, null)} className="form" reset>
            <label className="f">Course name<input name="name" required placeholder="e.g. Mathematics Advanced" /></label>
            <label className="f">Years<input name="years" required placeholder="e.g. Year 12" /></label>
            <label className="f">Group<select name="grp">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label className="f">Order <span>lower numbers show first</span><input name="position" type="number" defaultValue={cs.length} /></label>
            <div><Submit>Create course</Submit></div>
          </ActionForm>
        </div>
      )}
    </>
  );
}
