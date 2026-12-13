import { requireRole } from '@/lib/auth';
import { myClasses, names } from '@/lib/teacher';
import { signedUrls } from '@/lib/signed';
import { Empty, PageHead } from '@/components/ui';
import { MathText, QuestionPrompt } from '@/components/Math';
import { MarkForm } from '@/components/MarkForm';
import { fmtDate } from '@/lib/util';
import type { Assignment, Question, QuestionKey, Response } from '@/lib/types';

export default async function Marking() {
  const me = await requireRole('teacher');
  const { sb, classes } = await myClasses(me);
  const { data: as } = classes.length ? await sb.from('assignments').select('*').in('class_id', classes.map((c) => c.id)) : { data: [] };
  const assigns = (as ?? []) as Assignment[];
  const aids = assigns.map((a) => a.id);
  const [{ data: pend }, { data: recent }] = aids.length
    ? await Promise.all([
        sb.from('responses').select('*').eq('status', 'pending').in('assignment_id', aids).order('updated_at'),
        sb.from('responses').select('*').eq('status', 'marked').eq('auto', false).in('assignment_id', aids).order('updated_at', { ascending: false }).limit(8),
      ])
    : [{ data: [] }, { data: [] }];
  const rs = [...(pend ?? []), ...(recent ?? [])] as Response[];
  const qids = [...new Set(rs.map((r) => r.question_id))];
  const [{ data: qs }, { data: ks }] = qids.length
    ? await Promise.all([sb.from('questions').select('*').in('id', qids), sb.from('question_keys').select('*').in('question_id', qids)])
    : [{ data: [] }, { data: [] }];
  const qmap = new Map(((qs ?? []) as Question[]).map((q) => [q.id, q]));
  const kmap = new Map(((ks ?? []) as QuestionKey[]).map((k) => [k.question_id, k]));
  const who = await names(sb, rs.map((r) => r.student_id));
  const urls = await signedUrls(sb, (pend ?? []).map((r) => r.image_path));
  const pending = (pend ?? []) as Response[];
  return (
    <>
      <PageHead kicker="Teacher" title={pending.length ? `${pending.length} answer${pending.length > 1 ? 's' : ''} to mark` : 'Marking'}>Photos of handwritten working, oldest first. Your mark and feedback go straight to the student.</PageHead>
      <div className="stack">
        {pending.map((r) => {
          const q = qmap.get(r.question_id), a = assigns.find((x) => x.id === r.assignment_id), c = classes.find((x) => x.id === a?.class_id);
          if (!q) return null;
          return (
            <div key={r.id} className="card split">
              <div>
                <p className="kick">{who.get(r.student_id)} · {c?.name} · {a?.title} · {fmtDate(r.updated_at)}</p>
                <QuestionPrompt q={q} />
                {urls.get(r.image_path!) ? <a href={urls.get(r.image_path!)} target="_blank" rel="noopener noreferrer"><img className="work" src={urls.get(r.image_path!)} alt={`Working from ${who.get(r.student_id)}`} /></a> : <p className="mut">Photo unavailable.</p>}
              </div>
              <div>
                <div className="fb ok small"><b>Marking guide:</b> <MathText as="div" text={kmap.get(q.id)?.solution || 'No guide written yet.'} lines /></div>
                <div style={{ marginTop: 14 }}><MarkForm id={r.id} max={Number(q.marks)} /></div>
              </div>
            </div>
          );
        })}
        {!pending.length && <Empty>Nothing waiting. New photo uploads from your students appear here.</Empty>}
      </div>
      {(recent ?? []).length > 0 && (
        <>
          <h2 className="sec">Recently marked</h2>
          <div className="card scroll"><table className="stack-t">
            <thead><tr><th>Student</th><th>Question</th><th>Mark</th><th>Feedback</th></tr></thead>
            <tbody>{((recent ?? []) as Response[]).map((r) => (
              <tr key={r.id}><td>{who.get(r.student_id)}</td><td>{qmap.get(r.question_id) && <QuestionPrompt q={qmap.get(r.question_id)!} className="" small />}</td><td>{r.mark}/{qmap.get(r.question_id)?.marks}</td><td><MathText text={r.feedback ?? ''} /></td></tr>
            ))}</tbody>
          </table></div>
        </>
      )}
    </>
  );
}
