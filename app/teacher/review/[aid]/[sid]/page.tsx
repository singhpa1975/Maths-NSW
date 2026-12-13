import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { names } from '@/lib/teacher';
import { signedUrls } from '@/lib/signed';
import { MathText, QuestionPrompt } from '@/components/Math';
import { MarkForm } from '@/components/MarkForm';
import { Crumbs } from '@/components/ui';
import { fmtDate } from '@/lib/util';
import { qTypeLabel, type Question, type QuestionKey, type Response } from '@/lib/types';

export default async function Review({ params }: { params: Promise<{ aid: string; sid: string }> }) {
  const { aid, sid } = await params;
  await requireRole('teacher');
  const sb = await createClient();
  const { data: a } = await sb.from('assignments').select('*, classes(name)').eq('id', aid).maybeSingle();
  if (!a) notFound();
  const { data: aq } = await sb.from('assignment_questions').select('question_id').eq('assignment_id', aid).order('position');
  const ids = (aq ?? []).map((x) => x.question_id);
  const [{ data: qs }, { data: ks }, { data: rs }] = await Promise.all([
    sb.from('questions').select('*').in('id', ids), sb.from('question_keys').select('*').in('question_id', ids),
    sb.from('responses').select('*').eq('assignment_id', aid).eq('student_id', sid),
  ]);
  const who = await names(sb, [sid]);
  const urls = await signedUrls(sb, (rs ?? []).map((r) => r.image_path));
  return (
    <>
      <Crumbs items={[['Progress', `/teacher/progress?class=${a.class_id}`], [`${who.get(sid)} · ${a.title}`]]} />
      <h1>{who.get(sid)}</h1>
      <p className="mut">{a.classes?.name} · {a.title} · due {fmtDate(a.due)}</p>
      <div className="stack">
        {ids.map((id, i) => {
          const q = (qs ?? []).find((x) => x.id === id) as Question | undefined;
          if (!q) return null;
          const k = (ks ?? []).find((x) => x.question_id === id) as QuestionKey | undefined;
          const r = (rs ?? []).find((x) => x.question_id === id) as Response | undefined;
          const answer = !r ? null : q.type === 'mc' ? q.options[Number(r.value)] ?? r.value : r.value;
          return (
            <div key={id} className="card split">
              <div>
                <div className="row between"><span className="qn">Question {i + 1}</span><span className="small mut">{qTypeLabel[q.type]} · {q.marks} marks</span></div>
                <QuestionPrompt q={q} />
                {k && (k.answer || k.solution) && <div className="fb ok small"><b>Answer:</b> <MathText text={q.type === 'mc' ? q.options[Number(k.answer)] ?? '' : k.answer} /> <MathText as="div" text={k.solution} lines /></div>}
              </div>
              <div>
                {!r ? <p className="mut">Not answered yet.</p> : (
                  <>
                    {answer && <p><b>Their answer:</b> <MathText text={answer} /></p>}
                    {r.image_path && urls.get(r.image_path) && <img className="work" src={urls.get(r.image_path)} alt="Student working" />}
                    <p className="small mut" style={{ marginTop: 8 }}>{r.status === 'pending' ? 'Waiting to be marked' : `${r.auto ? 'Marked automatically' : 'Marked'}: ${r.mark}/${q.marks}`} · {fmtDate(r.updated_at)}</p>
                    <MarkForm id={r.id} max={Number(q.marks)} mark={r.mark} feedback={r.status === 'marked' ? r.feedback : ''} label={r.status === 'pending' ? 'Save mark and feedback' : 'Change mark'} />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p style={{ marginTop: 20 }}><Link href={`/teacher/progress?class=${a.class_id}&student=${sid}#message`}>Send {who.get(sid)} a message</Link></p>
    </>
  );
}
