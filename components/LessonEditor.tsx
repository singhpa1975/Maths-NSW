'use client';
import { useState } from 'react';
import { ActionForm, Submit, type ActionState } from './ActionForm';
import { MathText } from './Math';
import { TopicSelect } from './TopicSelect';
import { createClient } from '@/lib/supabase/client';
import { lessonHtml, mediaUrl } from '@/lib/util';
import type { TopicOption } from '@/lib/options';
import type { Lesson } from '@/lib/types';

type Act = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function LessonEditor({ lesson, topics, topicId, save, remove }: { lesson: Lesson | null; topics: TopicOption[]; topicId: string; save: Act; remove?: Act }) {
  const [body, setBody] = useState(lesson?.body ?? '## Heading\nExplain the idea here. Write maths between dollar signs, like $y = mx + c$.\n\n$$m = \\frac{y_2 - y_1}{x_2 - x_1}$$\n\n- A list item\n- Another list item');
  const [video, setVideo] = useState(lesson?.video_path ?? '');
  const [image, setImage] = useState(lesson?.image_path ?? '');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  async function upload(file: File | undefined, kind: 'video' | 'image') {
    if (!file) return;
    if (kind === 'video' && file.size > 50 * 1024 * 1024) return setErr('That video is over 50 MB. Upload it to YouTube or Vimeo and paste the link instead, or raise the file size limit in Supabase Storage settings.');
    setBusy(kind); setErr('');
    const ext = (file.name.split('.').pop() || (kind === 'video' ? 'mp4' : 'png')).toLowerCase();
    const path = `${kind}s/${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from('lesson-media').upload(path, file, { contentType: file.type });
    setBusy('');
    if (error) return setErr(error.message);
    if (kind === 'video') setVideo(path); else setImage(path);
  }

  return (
    <>
      <ActionForm action={save} className="form">
        <label className="f wide">Title<input name="title" defaultValue={lesson?.title} required /></label>
        <label className="f">Topic<TopicSelect topics={topics} defaultValue={lesson?.topic_id ?? topicId} /></label>
        <label className="f">Order in topic <span>lower numbers show first</span><input name="position" type="number" defaultValue={lesson?.position ?? 0} /></label>
        <div className="wide split" style={{ gap: 16 }}>
          <label className="f">Lesson content
            <span>Maths between $…$, a display line between $$…$$, “## ” for a heading, “- ” for a list, and a blank line between paragraphs.</span>
            <textarea name="body" rows={18} value={body} onChange={(e) => setBody(e.target.value)} style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 15 }} />
          </label>
          <div><p className="small" style={{ fontWeight: 600, margin: '0 0 5px' }}>Preview</p><MathText as="div" className="lesson preview" html={lessonHtml(body)} /></div>
        </div>
        <label className="f wide">Video link <span>YouTube or Vimeo links play inside the lesson; other links open in a new tab</span>
          <input name="video_url" type="url" placeholder="https://www.youtube.com/watch?v=…" defaultValue={lesson?.video_url} /></label>
        <div className="f">
          <span className="small" style={{ fontWeight: 600 }}>Or upload a video file <span className="mut" style={{ fontWeight: 400 }}>(MP4, up to 50 MB)</span></span>
          <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => upload(e.target.files?.[0], 'video')} />
          {busy === 'video' && <span className="small mut">Uploading video…</span>}
          {video && <div className="row small"><span className="pill ok">Video uploaded</span><button type="button" className="btn quiet" onClick={() => setVideo('')}>Remove</button></div>}
        </div>
        <div className="f">
          <span className="small" style={{ fontWeight: 600 }}>Diagram or worksheet image <span className="mut" style={{ fontWeight: 400 }}>(optional)</span></span>
          <input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0], 'image')} />
          {busy === 'image' && <span className="small mut">Uploading image…</span>}
          {image && <div className="row small"><img src={mediaUrl(image)} alt="" style={{ height: 48, borderRadius: 6 }} /><button type="button" className="btn quiet" onClick={() => setImage('')}>Remove</button></div>}
        </div>
        <input type="hidden" name="video_path" value={video} />
        <input type="hidden" name="image_path" value={image} />
        {err && <p className="msg err wide">{err}</p>}
        <div className="row wide"><Submit>{lesson ? 'Save lesson' : 'Publish lesson'}</Submit></div>
      </ActionForm>
      {remove && (
        <ActionForm action={remove} style={{ marginTop: 18 }}>
          <Submit className="btn danger" confirm="Delete this lesson? Its questions stay in the question bank. Work already set from it keeps its questions.">Delete lesson</Submit>
        </ActionForm>
      )}
    </>
  );
}
