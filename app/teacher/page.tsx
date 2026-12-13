import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { myClasses } from '@/lib/teacher';
import { classSummary, loadClassData } from '@/lib/progress';
import { Bar, Empty, PageHead } from '@/components/ui';

export default async function TeacherHome() {
  const me = await requireRole('teacher');
  const { sb, classes } = await myClasses(me);
  const d = await loadClassData(sb, classes);
  const { data: courses } = await sb.from('courses').select('id, name, years');
  return (
    <>
      <PageHead kicker={`Teacher · ${me.full_name}`} title="My classes">Set work, mark handwritten answers and follow each student&apos;s progress.</PageHead>
      {classes.length ? (
        <div className="grid">
          {classes.map((c) => {
            const s = classSummary(d, c);
            const co = (courses ?? []).find((x) => x.id === c.course_id);
            const pend = d.responses.filter((r) => r.status === 'pending' && s.assignments.some((a) => a.id === r.assignment_id)).length;
            return (
              <div key={c.id} className="card">
                <p className="mut small" style={{ margin: '0 0 4px' }}>{co ? `${co.years} · ${co.name}` : 'No course set'}</p>
                <h2>{c.name}</h2>
                <p className="small">{s.students.length} students · {s.assignments.length} pieces of work{pend ? <> · <b>{pend} to mark</b></> : null}</p>
                <p className="small mut" style={{ marginBottom: 4 }}>Completion {s.comp}%</p><Bar pct={s.comp} />
                <p className="small mut" style={{ margin: '10px 0 4px' }}>Average mark {s.avg == null ? '–' : `${s.avg}%`}</p><Bar pct={s.avg ?? 0} />
                <div className="row" style={{ marginTop: 14 }}>
                  <Link className="btn" href={`/teacher/progress?class=${c.id}`}>Progress</Link>
                  <Link className="btn ghost" href={`/teacher/assign?class=${c.id}`}>Assign work</Link>
                  {co && <Link className="btn quiet" href={`/learn/course/${co.id}`}>Materials</Link>}
                </div>
              </div>
            );
          })}
        </div>
      ) : <Empty>No classes are assigned to you yet. Your administrator assigns classes.</Empty>}
    </>
  );
}
