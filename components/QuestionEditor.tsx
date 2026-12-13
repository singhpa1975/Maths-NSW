'use client';
import { useState } from 'react';
import { ActionForm, Submit, type ActionState } from './ActionForm';
import { MathText } from './Math';
import { TopicSelect } from './TopicSelect';
import { createClient } from '@/lib/supabase/client';
import { mediaUrl } from '@/lib/util';
import type { LessonOption, TopicOption } from '@/lib/options';
import type { QType, Question, QuestionKey } from '@/lib/types';

type Act = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function QuestionEditor({ q, k, topics, lessons, topicId, lessonId, back, save }: {
  q: Question | null; k: QuestionKey | null; topics: TopicOption[]; lessons: LessonOption[];
  topicId: string; lessonId: string; back: string; save: Act;
}) {
  const [type, setType] = useState<QType>(q?.type ?? 'num');
  const [topic, setTopic] = useState(q?.topic_id ?? topicId);
  const [prompt, setPrompt] = useState(q?.prompt ?? '');
  const [opts, setOpts] = useState<string[]>(q?.options?.length ? q.options : ['', '', '', '']);
  const [right, setRight] = useState(q?.type === 'mc' ? Number(k?.answer ?? 0) : 0);
  const [solution, setSolution] = useState(k?.solution ?? '');
  const [image, setImage] = useState(q?.image_path ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function upload(file: File | null | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErr('That file is not an image. Use a PNG or JPG screenshot.');
    if (file.size > 10 * 1024 * 1024) return setErr('That image is over 10 MB. Crop it or save it smaller and try again.');
    setBusy(true); setErr('');
    const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'png';
    const path = `questions/${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from('lesson-media').upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) return setErr(error.message);
    setImage(path);
  }
  const lessonList = lessons.filter((l) => l.topic_id === topic);

  return (
    <ActionForm action={save} className="form" reset={!q} onOk={() => { if (!q) { setPrompt(''); setOpts(['', '', '', '']); setRight(0); setSolution(''); setImage(''); setErr(''); } }}>
      <label className="f">Topic<TopicSelect topics={topics} value={topic} onChange={setTopic} /></label>
      <label className="f">Lesson <span>students see it in this lesson</span>
        <select name="lesson_id" defaultValue={q ? q.lesson_id ?? '' : lessonId} key={topic}>
          <option value="">Not in a lesson (bank only)</option>
          {lessonList.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </label>
      <label className="f">Type
        <select name="type" value={type} onChange={(e) => setType(e.target.value as QType)}>
          <option value="num">Numeric (marked automatically)</option>
          <option value="mc">Multiple choice (marked automatically)</option>
          <option value="written">Handwritten photo (teacher marks)</option>
        </select>
      </label>
      <label className="f">Marks<input name="marks" type="number" min="0.5" step="0.5" defaultValue={q?.marks ?? (type === 'written' ? 2 : 1)} required /></label>
      <label className="f">Order in lesson<input name="position" type="number" defaultValue={q?.position ?? 0} /></label>
      <div className="wide split" style={{ gap: 16 }}>
        <label className="f">Question <span>maths between $…$, e.g. Solve $2x + 3 = 11$. Press Enter for a new line. Optional if you add an image.</span>
          <textarea name="prompt" rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} required={!image} /></label>
        <div><p className="small" style={{ fontWeight: 600, margin: '0 0 5px' }}>Preview</p>
          <div className="preview">
            {prompt || !image ? <MathText as="div" className="lesson" text={prompt || 'Your question appears here.'} lines /> : null}
            {image && <img className="qimg" src={mediaUrl(image)} alt="Question diagram" />}
          </div>
        </div>
      </div>
      <div className="f wide qimg-drop" tabIndex={0}
        onPaste={(e) => { const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); upload(f); } }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0]); }}>
        <span className="small" style={{ fontWeight: 600 }}>Image <span className="mut" style={{ fontWeight: 400 }}>(optional) a diagram, graph, table or a screenshot of the whole question. Choose a file, drag one here, or click here and paste a screenshot (Ctrl+V / ⌘V).</span></span>
        <input type="file" accept="image/*" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        {busy && <span className="small mut">Uploading image…</span>}
        {image && <div className="row small"><span className="pill ok">Image added</span><button type="button" className="btn quiet" onClick={() => setImage('')}>Remove image</button></div>}
        {err && <p className="msg err">{err}</p>}
      </div>
      <input type="hidden" name="image_path" value={image} />

      {type === 'num' && (
        <label className="f">Correct answer <span>a number or fraction: -2, 0.75 or 3/4 (equivalent forms are accepted)</span>
          <input name="answer" defaultValue={q?.type === 'num' ? k?.answer : ''} required /></label>
      )}

      {type === 'mc' && (
        <fieldset className="wide" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Options: select the correct one</legend>
          {opts.map((o, i) => (
            <div key={i} className="opt" style={{ cursor: 'default' }}>
              <input type="radio" aria-label={`Option ${i + 1} is correct`} checked={right === i} onChange={() => setRight(i)} />
              <input value={o} placeholder={`Option ${i + 1}, e.g. $x = 4$`} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} />
              <span style={{ minWidth: 80 }}><MathText text={o} /></span>
              {opts.length > 2 && <button type="button" className="btn quiet" aria-label={`Remove option ${i + 1}`} onClick={() => { setOpts(opts.filter((_, j) => j !== i)); if (right >= i && right > 0) setRight(right - 1); }}>×</button>}
            </div>
          ))}
          {opts.length < 8 && <button type="button" className="btn quiet" onClick={() => setOpts([...opts, ''])}>+ Add option</button>}
          <input type="hidden" name="options" value={JSON.stringify(opts.filter((o) => o.trim()))} />
          <input type="hidden" name="answer" value={opts[right]?.trim() ? String(opts.slice(0, right).filter((o) => o.trim()).length) : '-1'} />
        </fieldset>
      )}

      <label className="f wide">{type === 'written' ? 'Marking guide and worked solution' : 'Worked solution'}
        <span>{type === 'written' ? 'shown to the teacher while marking' : 'shown to a student who gets it wrong'}</span>
        <textarea name="solution" rows={3} value={solution} onChange={(e) => setSolution(e.target.value)} /></label>
      {solution && <MathText as="div" className="wide preview small" text={solution} lines />}
      <input type="hidden" name="back" value={back} />
      <div className="row wide">
        <Submit disabled={busy}>{q ? 'Save question' : 'Save and finish'}</Submit>
        {!q && <Submit className="btn ghost" name="again" value="1" disabled={busy}>Save and add another</Submit>}
      </div>
    </ActionForm>
  );
}
