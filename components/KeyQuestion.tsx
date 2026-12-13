import Link from 'next/link';
import { MathText, QuestionPrompt } from './Math';
import { qTypeLabel, type Question, type QuestionKey } from '@/lib/types';

/** A question with its answer and worked solution, for teachers and administrators. */
export function KeyQuestion({ q, n, k, editable, back }: { q: Question; n: number; k?: QuestionKey; editable?: boolean; back?: string }) {
  return (
    <div className="q">
      <div className="row between"><span className="qn">Question {n}</span><span className="mut small">{qTypeLabel[q.type]} · {q.marks} mark{Number(q.marks) === 1 ? '' : 's'}</span></div>
      <QuestionPrompt q={q} />
      {q.type === 'num' && k && <p className="fb ok"><b>Answer:</b> <MathText text={k.answer} /></p>}
      {q.type === 'mc' && q.options.map((o, j) => (
        <div key={j} className={`opt ${String(j) === k?.answer ? 'right' : ''}`}>{String(j) === k?.answer ? <b aria-label="Correct">✓</b> : <span style={{ width: 12 }} />}<MathText text={o} /></div>
      ))}
      {k?.solution && <div className="fb ok"><b>Solution:</b> <MathText as="div" text={k.solution} lines /></div>}
      {editable && <div className="row" style={{ marginTop: 8 }}><Link className="btn quiet" href={`/admin/questions/${q.id}/edit${back ? `?back=${encodeURIComponent(back)}` : ''}`}>Edit question</Link></div>}
    </div>
  );
}
