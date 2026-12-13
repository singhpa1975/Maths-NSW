'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MathText } from './Math';
import { answerQuestion, submitWritten } from '@/app/student/actions';
import { createClient } from '@/lib/supabase/client';
import { shrinkImage } from '@/lib/image';
import { fmtDate } from '@/lib/util';
import { qTypeLabel, type Question, type Response } from '@/lib/types';

export function StudentQuestion({ q, n, assignmentId, resp, locked, imageUrl }: {
  q: Question; n: number; assignmentId: string | null; resp: Response | null; locked: boolean; imageUrl: string;
}) {
  const router = useRouter();
  const [val, setVal] = useState(resp?.value ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function check() {
    if (!val) return setErr(q.type === 'mc' ? 'Choose an option first.' : 'Type your answer first.');
    setBusy(true); setErr('');
    const r = await answerQuestion(q.id, assignmentId, val);
    setBusy(false);
    if (r.error) setErr(r.error); else router.refresh();
  }

  async function upload() {
    if (!file || !assignmentId) return setErr('Choose a photo of your working first.');
    setBusy(true); setErr('');
    try {
      const sb = createClient();
      const { data } = await sb.auth.getUser();
      if (!data.user) throw new Error('Please sign in again.');
      const blob = await shrinkImage(file);
      const path = `${data.user.id}/${assignmentId}/${q.id}-${Date.now()}.jpg`;
      const { error } = await sb.storage.from('submissions').upload(path, blob, { contentType: 'image/jpeg' });
      if (error) throw new Error(error.message);
      const r = await submitWritten(q.id, assignmentId, path);
      if (r.error) throw new Error(r.error);
      setFile(null); setPreview('');
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="q">
      <div className="row between"><span className="qn">Question {n}</span><span className="mut small">{qTypeLabel[q.type]} · {q.marks} mark{Number(q.marks) === 1 ? '' : 's'}</span></div>
      <MathText as="div" text={q.prompt} className="lesson" />

      {q.type === 'num' && (
        <div className="row" style={{ marginTop: 10 }}>
          <input style={{ flex: '1 1 160px', width: 'auto' }} inputMode="decimal" autoComplete="off" aria-label="Your answer" placeholder="Your answer"
            value={val} disabled={locked || busy} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') check(); }} />
          <button className="btn" onClick={check} disabled={locked || busy}>Check</button>
        </div>
      )}

      {q.type === 'mc' && (
        <div style={{ marginTop: 6 }}>
          {q.options.map((o, j) => (
            <label key={j} className="opt">
              <input type="radio" name={`mc-${q.id}-${assignmentId}`} value={j} checked={val === String(j)} disabled={locked || busy} onChange={() => setVal(String(j))} />
              <MathText text={o} />
            </label>
          ))}
          <button className="btn" style={{ marginTop: 6 }} onClick={check} disabled={locked || busy}>Check</button>
        </div>
      )}

      {q.type === 'written' && (!assignmentId ? (
        <p className="mut small">Handwritten questions are marked by your teacher when they set this lesson as work.</p>
      ) : (
        <>
          {imageUrl && <img className="work" src={imageUrl} alt="Your uploaded working" />}
          {!locked ? (
            <>
              <div className="row" style={{ marginTop: 10 }}>
                <label className="btn ghost" style={{ position: 'relative' }}>
                  {resp ? 'Replace photo' : 'Take or choose a photo'}
                  <input type="file" accept="image/*" capture="environment" style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                    onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); setPreview(f ? URL.createObjectURL(f) : ''); }} />
                </label>
                <button className="btn" onClick={upload} disabled={!file || busy}>{busy ? 'Uploading…' : 'Submit'}</button>
              </div>
              {preview && <img className="work" src={preview} alt="Preview of your photo" />}
            </>
          ) : null}
        </>
      ))}

      {err && <p className="fb bad" role="alert">{err}</p>}
      {resp && resp.status === 'pending' && <p className="fb wait">Submitted {fmtDate(resp.updated_at)}. Waiting for your teacher to mark it.</p>}
      {resp && resp.status === 'marked' && (
        <p className={`fb ${Number(resp.mark) >= Number(q.marks) ? 'ok' : 'bad'}`}><b>{resp.mark} / {q.marks}</b> · <MathText text={resp.feedback ?? ''} /></p>
      )}
    </div>
  );
}
