import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { myWork } from '@/lib/student';
import { studentScore } from '@/lib/progress';
import { Bar, Empty, PageHead } from '@/components/ui';
import { MathText } from '@/components/Math';
import { fmtDate, today } from '@/lib/util';

export default async function StudentHome() {
  const me = await requireRole('student');
  const { sb, classes, d } = await myWork(me);
  const as = [...d.assignments].sort((a, b) => a.due.localeCompare(b.due));
  let got = 0, mt = 0, done = 0, n = 0;
  const rows = as.map((a) => { const s = studentScore(d, a.id, me.id); got += s.got; mt += s.markedTot; done += s.done; n += s.n; return { a, s }; });
  const todo = rows.filter((r) => r.s.done < r.s.n), finished = rows.filter((r) => r.s.done === r.s.n);
  const lids = [...new Set(as.map((a) => a.lesson_id).filter(Boolean))] as string[];
  const { data: ls } = lids.length ? await sb.from('lessons').select('id, title').in('id', lids) : { data: [] };
  const fbs = d.responses.filter((r) => r.status === 'marked' && !r.auto).sort((x, y) => y.updated_at.localeCompare(x.updated_at)).slice(0, 4);
  const card = ({ a, s }: (typeof rows)[number]) => {
    const st = s.done === s.n ? (s.pending ? <span className="pill warn">Awaiting marking</span> : <span className="pill ok">Complete</span>) : a.due < today() ? <span className="pill bad">Overdue</span> : <span className="pill">To do</span>;
    return (
      <div key={a.id} className="card">
        <div className="row between" style={{ marginBottom: 8 }}>{st}<span className="mut small">Due {fmtDate(a.due)}</span></div>
        <h3>{a.title}</h3>
        <p className="mut small">{a.kind === 'assessment' ? 'Assessment' : 'Activity'} · {classes.find((c) => c.id === a.class_id)?.name}{a.lesson_id ? ` · ${(ls ?? []).find((l) => l.id === a.lesson_id)?.title ?? ''}` : ''}</p>
        <Bar pct={s.comp} />
        <div className="row between" style={{ marginTop: 12 }}>
          <span className="small">{s.done}/{s.n} answered{s.markedTot ? ` · ${s.got}/${s.markedTot} marks` : ''}</span>
          <Link className="btn" href={`/student/work/${a.id}`}>{s.done === 0 ? 'Start' : s.done < s.n ? 'Continue' : 'Review'}</Link>
        </div>
      </div>
    );
  };
  return (
    <>
      <PageHead kicker={classes.map((c) => c.name).join(', ') || 'Student'} title={`Hi ${me.full_name.split(' ')[0]}`}>Work your teacher has set, newest due first. Practise any topic under Lessons.</PageHead>
      <div className="kpis">
        <div className="card kpi"><b>{todo.length}</b><span>to finish</span></div>
        <div className="card kpi"><b>{n ? Math.round((done / n) * 100) : 0}%</b><span>questions answered</span></div>
        <div className="card kpi"><b>{mt ? `${Math.round((got / mt) * 100)}%` : '–'}</b><span>average mark so far</span></div>
      </div>
      <h2 className="sec">To do</h2>
      {todo.length ? <div className="grid">{todo.map(card)}</div> : <Empty>You&apos;re all caught up.</Empty>}
      {finished.length > 0 && <><h2 className="sec">Finished</h2><div className="grid">{finished.map(card)}</div></>}
      <h2 className="sec">Latest feedback from your teacher</h2>
      {fbs.length ? <div className="stack">{fbs.map((r) => (
        <div key={r.id} className="card"><p className="mut small" style={{ marginBottom: 4 }}>{as.find((a) => a.id === r.assignment_id)?.title} · {r.mark} marks · {fmtDate(r.updated_at)}</p><MathText as="div" text={r.feedback ?? ''} /></div>
      ))}</div> : <Empty>Feedback on your handwritten work appears here.</Empty>}
    </>
  );
}
