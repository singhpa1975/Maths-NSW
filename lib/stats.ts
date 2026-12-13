import type { Question, Response } from './types';

export type Score = { got: number; tot: number; markedTot: number; done: number; n: number; pending: number; pct: number | null; comp: number };

/** Score for one student on one piece of work. */
export function score(qids: string[], qs: Map<string, Pick<Question, 'marks'>>, rs: Response[]): Score {
  let got = 0, tot = 0, markedTot = 0, done = 0, pending = 0;
  for (const id of qids) {
    const q = qs.get(id);
    if (!q) continue;
    tot += Number(q.marks);
    const r = rs.find((x) => x.question_id === id);
    if (!r) continue;
    done++;
    if (r.status === 'marked') { got += Number(r.mark ?? 0); markedTot += Number(q.marks); } else pending++;
  }
  return { got, tot, markedTot, done, n: qids.length, pending, pct: markedTot ? Math.round((got / markedTot) * 100) : null, comp: qids.length ? Math.round((done / qids.length) * 100) : 0 };
}
