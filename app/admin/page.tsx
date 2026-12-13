import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Bar, PageHead } from '@/components/ui';
import { classSummary, loadClassData } from '@/lib/progress';
import type { Klass, Profile } from '@/lib/types';

export default async function Overview() {
  const sb = await createClient();
  const [{ data: people }, { data: courses }, { data: topics }, { data: lessons }, { count: qn }, { count: pend }, { data: cls }] = await Promise.all([
    sb.from('profiles').select('id, full_name, role'),
    sb.from('courses').select('id, name, years').order('position'),
    sb.from('topics').select('id, course_id'),
    sb.from('lessons').select('topic_id'),
    sb.from('questions').select('id', { count: 'exact', head: true }),
    sb.from('responses').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('classes').select('*').order('name'),
  ]);
  const classes = (cls ?? []) as Klass[];
  const d = await loadClassData(sb, classes);
  const ppl = (people ?? []) as Profile[];
  const withL = new Set((lessons ?? []).map((l) => l.topic_id));
  const kpis: [number, string][] = [
    [ppl.filter((p) => p.role === 'student').length, 'students'], [ppl.filter((p) => p.role === 'teacher').length, 'teachers'],
    [(courses ?? []).length, 'courses'], [(topics ?? []).length, 'topics'], [(lessons ?? []).length, 'lessons'],
    [qn ?? 0, 'questions'], [pend ?? 0, 'answers awaiting marking'],
  ];
  return (
    <>
      <PageHead kicker="Administrator" title="Overview">How the platform is being used, and where content is still missing.</PageHead>
      <div className="kpis">{kpis.map(([n, l]) => <div key={l} className="card kpi"><b>{n}</b><span>{l}</span></div>)}</div>
      <div className="split sec">
        <section>
          <h2>Class performance</h2>
          <div className="card stack">
            {classes.map((c) => {
              const s = classSummary(d, c);
              const t = ppl.find((p) => p.id === c.teacher_id);
              return (
                <div key={c.id}>
                  <div className="row between"><b>{c.name}</b>{t ? <span className="small mut">{t.full_name}</span> : <span className="pill bad">No teacher</span>}</div>
                  <div className="row" style={{ gap: 8, marginTop: 6 }}><span className="small" style={{ width: 96 }}>Completion</span><div style={{ flex: 1 }}><Bar pct={s.comp} /></div><span className="small" style={{ width: 40 }}>{s.comp}%</span></div>
                  <div className="row" style={{ gap: 8, marginTop: 4 }}><span className="small" style={{ width: 96 }}>Avg mark</span><div style={{ flex: 1 }}><Bar pct={s.avg ?? 0} /></div><span className="small" style={{ width: 40 }}>{s.avg == null ? '–' : `${s.avg}%`}</span></div>
                </div>
              );
            })}
            {!classes.length && <p className="mut">No classes yet. <Link href="/admin/classes">Create one</Link>.</p>}
          </div>
        </section>
        <section>
          <h2>Content coverage</h2>
          <div className="card stack">
            {(courses ?? []).map((c) => {
              const ts = (topics ?? []).filter((t) => t.course_id === c.id);
              const n = ts.filter((t) => withL.has(t.id)).length;
              return (
                <Link key={c.id} href={`/learn/course/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                  <div className="row between small"><span><b>{c.name}</b> <span className="mut">{c.years}</span></span><span>{n}/{ts.length} topics</span></div>
                  <Bar pct={ts.length ? Math.round((n / ts.length) * 100) : 0} />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
