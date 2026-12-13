import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { myWork } from '@/lib/student';
import { studentScore } from '@/lib/progress';
import { names } from '@/lib/teacher';
import { Bar, Empty, PageHead } from '@/components/ui';
import { MathText, QuestionPrompt } from '@/components/Math';
import { fmtDate } from '@/lib/util';
import type { Question } from '@/lib/types';

export default async function Results() {
  const me = await requireRole('student');
  const { sb, d } = await myWork(me);
  const { data: notes } = await sb.from('comments').select('*').eq('student_id', me.id).order('created_at', { ascending: false });
  const who = await names(sb, (notes ?? []).map((n) => n.teacher_id).filter(Boolean));
  const marked = d.responses.filter((r) => r.status === 'marked').sort((x, y) => y.updated_at.localeCompare(x.updated_at)).slice(0, 30);
  const { data: qs } = marked.length ? await sb.from('questions').select('id, prompt, marks, type, image_path').in('id', marked.map((r) => r.question_id)) : { data: [] };
  return (
    <>
      <PageHead kicker="Student" title="Results and feedback">Your marks for each piece of work, and every comment from your teachers.</PageHead>
      <div className="split">
        <section>
          <h2>By piece of work</h2>
          {d.assignments.length ? (
            <div className="card"><table className="stack-t">
              <thead><tr><th>Work</th><th>Answered</th><th>Marks</th><th style={{ width: '30%' }}>Score</th></tr></thead>
              <tbody>{d.assignments.map((a) => {
                const s = studentScore(d, a.id, me.id);
                return (
                  <tr key={a.id}>
                    <td><Link href={`/student/work/${a.id}`}><b>{a.title}</b></Link><br /><span className="mut small">{a.kind === 'assessment' ? 'Assessment' : 'Activity'} · due {fmtDate(a.due)}</span></td>
                    <td>{s.done}/{s.n}</td>
                    <td>{s.got}/{s.tot}{s.pending ? <><br /><span className="mut small">{s.pending} awaiting marking</span></> : null}</td>
                    <td>{s.pct != null ? <><Bar pct={s.pct} /><span className="small">{s.pct}% of marked work</span></> : '–'}</td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          ) : <Empty>No work set yet.</Empty>}
        </section>
        <section>
          <h2>Messages from your teachers</h2>
          <div className="stack">
            {(notes ?? []).map((n) => <div key={n.id} className="card"><p className="mut small" style={{ marginBottom: 4 }}>{who.get(n.teacher_id)} · {fmtDate(n.created_at)}</p><p style={{ margin: 0 }}>{n.body}</p></div>)}
            {!(notes ?? []).length && <Empty>No messages yet.</Empty>}
          </div>
          <h2 className="sec">Marked questions</h2>
          <div className="stack">
            {marked.map((r) => {
              const q = (qs ?? []).find((x) => x.id === r.question_id) as Question | undefined;
              if (!q) return null;
              return (
                <div key={r.id} className="card">
                  <div className="row between"><span className="small mut">{d.assignments.find((a) => a.id === r.assignment_id)?.title}</span><b className="small">{r.mark}/{q.marks}</b></div>
                  <QuestionPrompt q={q} className="" />
                  <p className="small" style={{ margin: '6px 0 0' }}><MathText text={r.feedback ?? ''} /></p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
