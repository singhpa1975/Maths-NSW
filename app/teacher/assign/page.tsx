import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { myClasses } from '@/lib/teacher';
import { Empty, PageHead } from '@/components/ui';
import { AssignForm } from '@/components/AssignForm';
import { ActionForm, Submit } from '@/components/ActionForm';
import { createAssignment, deleteAssignment, updateDue } from '../actions';
import { addDays, fmtDate, topicLabel } from '@/lib/util';
import type { Assignment, QType } from '@/lib/types';

export default async function Assign({ searchParams }: { searchParams: Promise<{ class?: string; lesson?: string }> }) {
  const sp = await searchParams;
  const me = await requireRole('teacher');
  const { sb, classes } = await myClasses(me);
  if (!classes.length) return <Empty>You need a class before you can set work. Your administrator assigns classes.</Empty>;
  const [{ data: cs }, { data: ts }, { data: ls }, { data: qs }, { data: as }] = await Promise.all([
    sb.from('courses').select('id, name, years, position').order('position'),
    sb.from('topics').select('id, course_id, code, name, position').order('position'),
    sb.from('lessons').select('id, title, topic_id, position').order('position'),
    sb.from('questions').select('id, topic_id, lesson_id, prompt, type, marks, position, image_path').order('position'),
    sb.from('assignments').select('*').in('class_id', classes.map((c) => c.id)).order('due', { ascending: false }),
  ]);
  const lessons = (cs ?? []).flatMap((c) => (ts ?? []).filter((t) => t.course_id === c.id).flatMap((t) =>
    (ls ?? []).filter((l) => l.topic_id === t.id).map((l) => ({
      id: l.id, title: l.title, course: `${c.years} · ${c.name}`, topic: topicLabel(t),
      questions: (qs ?? []).filter((q) => q.topic_id === t.id)
        .sort((a, b) => Number(b.lesson_id === l.id) - Number(a.lesson_id === l.id))
        .map((q) => ({ id: q.id, prompt: q.prompt, image_path: q.image_path ?? '', type: q.type as QType, marks: Number(q.marks), inLesson: q.lesson_id === l.id })),
    }))));
  const set = (as ?? []) as Assignment[];
  return (
    <>
      <PageHead kicker="Teacher" title="Assign work">Choose a lesson and its questions, set a due date, and it appears on your students&apos; My work page.</PageHead>
      <div className="split">
        <section className="card">
          <h2>Set an activity or assessment</h2>
          <AssignForm classes={classes} lessons={lessons} classId={sp.class ?? classes[0].id} lessonId={sp.lesson ?? ''} due={addDays(7)} action={createAssignment} />
        </section>
        <section>
          <h2>Work you have set</h2>
          <div className="stack">
            {set.map((a) => (
              <div key={a.id} className="card">
                <div className="row between"><span className={`pill ${a.kind === 'assessment' ? 'warn' : ''}`}>{a.kind === 'assessment' ? 'Assessment' : 'Activity'}</span><span className="small mut">{classes.find((c) => c.id === a.class_id)?.name} · due {fmtDate(a.due)}</span></div>
                <h3 style={{ marginTop: 8 }}>{a.title}</h3>
                <div className="row">
                  <Link className="btn quiet" href={`/teacher/progress?class=${a.class_id}`}>Progress</Link>
                  <details className="edit" style={{ marginTop: 0 }}><summary>Change due date</summary>
                    <ActionForm action={updateDue.bind(null, a.id)} className="row"><input name="due" type="date" defaultValue={a.due} style={{ width: 'auto' }} /><Submit className="btn ghost">Save</Submit></ActionForm>
                  </details>
                  <ActionForm action={deleteAssignment.bind(null, a.id)}><Submit className="btn quiet" confirm={`Remove “${a.title}”? Students' answers to it are deleted too.`}>Remove</Submit></ActionForm>
                </div>
              </div>
            ))}
            {!set.length && <Empty>Nothing set yet.</Empty>}
          </div>
        </section>
      </div>
    </>
  );
}
