import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { myClasses, names } from '@/lib/teacher';
import { loadClassData, studentScore } from '@/lib/progress';
import { Bar, Empty, PageHead } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { sendComment } from '../actions';
import { fmtDate, today } from '@/lib/util';

export default async function Progress({ searchParams }: { searchParams: Promise<{ class?: string; student?: string }> }) {
  const sp = await searchParams;
  const me = await requireRole('teacher');
  const { sb, classes } = await myClasses(me);
  if (!classes.length) return <Empty>No classes are assigned to you yet.</Empty>;
  const c = classes.find((x) => x.id === sp.class) ?? classes[0];
  const d = await loadClassData(sb, [c]);
  const studs = d.students.get(c.id) ?? [];
  const who = await names(sb, studs);
  studs.sort((a, b) => (who.get(a) ?? '').localeCompare(who.get(b) ?? ''));
  const fb = sp.student && studs.includes(sp.student) ? sp.student : null;
  const { data: notes } = fb ? await sb.from('comments').select('*').eq('student_id', fb).order('created_at', { ascending: false }) : { data: [] };
  return (
    <>
      <PageHead kicker="Teacher" title="Progress and feedback">Select a cell to see that student&apos;s answers and change marks. Use Message for general feedback.</PageHead>
      <div className="row" style={{ marginBottom: 16 }}>
        {classes.map((x) => <Link key={x.id} className={`btn ${x.id === c.id ? '' : 'ghost'}`} href={`/teacher/progress?class=${x.id}`}>{x.name}</Link>)}
      </div>
      {d.assignments.length && studs.length ? (
        <div className="card scroll">
          <table>
            <thead><tr><th>Student</th>{d.assignments.map((a) => <th key={a.id}>{a.title}<br /><span style={{ fontWeight: 400 }}>due {fmtDate(a.due)}</span></th>)}<th>Overall</th><th /></tr></thead>
            <tbody>
              {studs.map((sid) => {
                let got = 0, tot = 0;
                return (
                  <tr key={sid}>
                    <td><b>{who.get(sid)}</b></td>
                    {d.assignments.map((a) => {
                      const s = studentScore(d, a.id, sid);
                      got += s.got; tot += s.tot;
                      const late = s.done < s.n && a.due < today();
                      const label = s.done === 0 ? <span className={`pill ${late ? 'bad' : ''}`}>{late ? 'Overdue' : 'Not started'}</span>
                        : s.done < s.n ? <span className={`pill ${late ? 'bad' : ''}`}>{s.done}/{s.n} done</span>
                        : s.pending ? <span className="pill warn">To mark</span> : <span className="pill ok">Done</span>;
                      return <td key={a.id}><Link href={`/teacher/review/${a.id}/${sid}`} style={{ textDecoration: 'none' }}>{label}<br /><span className="small" style={{ color: 'var(--ink)' }}>{s.got}/{s.tot} marks</span></Link></td>;
                    })}
                    <td style={{ minWidth: 130 }}>{tot ? <><Bar pct={Math.round((got / tot) * 100)} /><span className="small">{got}/{tot} · {Math.round((got / tot) * 100)}%</span></> : '–'}</td>
                    <td><Link className="btn quiet" href={`/teacher/progress?class=${c.id}&student=${sid}#message`}>Message</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <Empty>{studs.length ? 'No work set for this class yet.' : 'This class has no students yet.'}</Empty>}
      {fb && (
        <div className="card sec" id="message">
          <h2>Feedback for {who.get(fb)}</h2>
          {(notes ?? []).map((n) => <p key={n.id} className="small"><span className="mut">{fmtDate(n.created_at)} ·</span> {n.body}</p>)}
          <ActionForm action={sendComment.bind(null, fb)} className="form" reset>
            <label className="f wide">New message<textarea name="body" required placeholder="General feedback on their progress" /></label>
            <div><Submit>Send to student</Submit></div>
          </ActionForm>
        </div>
      )}
    </>
  );
}
