'use client';
import { useState } from 'react';
import { ActionForm, Submit, type ActionState } from './ActionForm';
import { MathText, QuestionPrompt } from './Math';
import { qTypeLabel, type QType } from '@/lib/types';

type L = { id: string; title: string; course: string; topic: string; questions: { id: string; prompt: string; image_path: string; type: QType; marks: number; inLesson: boolean }[] };

export function AssignForm({ classes, lessons, classId, lessonId, due, action }: {
  classes: { id: string; name: string }[]; lessons: L[]; classId: string; lessonId: string; due: string;
  action: (p: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  const [lid, setLid] = useState(lessonId);
  const [title, setTitle] = useState(lessons.find((l) => l.id === lessonId)?.title ?? '');
  const lesson = lessons.find((l) => l.id === lid);
  const courses = [...new Set(lessons.map((l) => l.course))];
  return (
    <ActionForm action={action} className="form" onOk={() => { setLid(''); setTitle(''); }}>
      <label className="f">Class<select name="class_id" defaultValue={classId} required>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="f">Type<select name="kind"><option value="activity">Activity (retries allowed)</option><option value="assessment">Assessment (one attempt)</option></select></label>
      <label className="f wide">Lesson
        <select name="lesson_id" value={lid} required onChange={(e) => { setLid(e.target.value); setTitle(lessons.find((l) => l.id === e.target.value)?.title ?? ''); }}>
          <option value="">Choose a lesson…</option>
          {courses.map((c) => <optgroup key={c} label={c}>{lessons.filter((l) => l.course === c).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</optgroup>)}
        </select>
      </label>
      <label className="f">Title<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label className="f">Due date<input name="due" type="date" defaultValue={due} required /></label>
      <fieldset className="wide" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>{lesson ? `Questions from ${lesson.topic}` : 'Questions'}</legend>
        {lesson ? lesson.questions.map((q) => (
          <label key={`${lid}-${q.id}`} className="opt">
            <input type="checkbox" name="q" value={q.id} defaultChecked={q.inLesson} />
            <span><QuestionPrompt q={q} className="" small /> <span className="mut small">· {qTypeLabel[q.type]}, {q.marks} mk{q.inLesson ? '' : ' · from the topic bank'}</span></span>
          </label>
        )) : <p className="mut small">Pick a lesson to see its questions. You can add extra questions from the same topic.</p>}
        {lesson && !lesson.questions.length && <p className="mut small">This topic has no questions yet.</p>}
      </fieldset>
      <div className="wide"><Submit>Assign to class</Submit></div>
    </ActionForm>
  );
}
