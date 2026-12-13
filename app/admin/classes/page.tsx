import { createClient } from '@/lib/supabase/server';
import { PageHead, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { deleteClass, enrol, saveClass, unenrol } from '../actions';
import type { Course, Klass, Profile } from '@/lib/types';

export default async function Classes() {
  const sb = await createClient();
  const [{ data: cls }, { data: cs }, { data: ps }, { data: courses }] = await Promise.all([
    sb.from('classes').select('*').order('name'),
    sb.from('class_students').select('class_id, student_id'),
    sb.from('profiles').select('id, full_name, role').order('full_name'),
    sb.from('courses').select('id, name, years').order('position'),
  ]);
  const people = (ps ?? []) as Profile[];
  const teachers = people.filter((p) => p.role === 'teacher');
  const students = people.filter((p) => p.role === 'student');
  const courseOpts = ((courses ?? []) as Course[]).map((c) => <option key={c.id} value={c.id}>{c.years} · {c.name}</option>);
  return (
    <>
      <PageHead kicker="Administrator" title="Classes and teachers">Assign a teacher to each class and choose its students. Teachers only see their own classes.</PageHead>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,340px),1fr))' }}>
        {((cls ?? []) as Klass[]).map((c) => {
          const ids = (cs ?? []).filter((x) => x.class_id === c.id).map((x) => x.student_id);
          const others = students.filter((s) => !ids.includes(s.id));
          return (
            <div key={c.id} className="card">
              <h2>{c.name}</h2>
              <ActionForm action={saveClass.bind(null, c.id)} className="stack">
                <label className="f">Class name<input name="name" defaultValue={c.name} required /></label>
                <label className="f">Course<select name="course_id" defaultValue={c.course_id ?? ''}><option value="">None</option>{courseOpts}</select></label>
                <label className="f">Teacher<select name="teacher_id" defaultValue={c.teacher_id ?? ''}><option value="">Unassigned</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label>
                <div><Submit className="btn ghost">Save class</Submit></div>
              </ActionForm>
              <p className="small" style={{ margin: '16px 0 6px', fontWeight: 600 }}>Students ({ids.length})</p>
              <div className="chips">
                {ids.map((sid) => (
                  <span key={sid} className="chip">{people.find((p) => p.id === sid)?.full_name ?? 'Unknown'}
                    <ActionForm action={unenrol.bind(null, c.id, sid)}><button aria-label="Remove from class">×</button></ActionForm>
                  </span>
                ))}
              </div>
              {others.length > 0 && (
                <ActionForm action={enrol.bind(null, c.id)} className="stack" style={{ marginTop: 10 }}>
                  <label className="f">Add students <span>hold Ctrl or ⌘ to pick several</span>
                    <select name="student_id" multiple size={Math.min(6, others.length)} style={{ minHeight: 0 }}>{others.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
                  </label>
                  <div><Submit className="btn ghost">Add to class</Submit></div>
                </ActionForm>
              )}
              <ActionForm action={deleteClass.bind(null, c.id)} style={{ marginTop: 14 }}>
                <Submit className="btn quiet" confirm={`Delete ${c.name}? All work set for this class, and students' answers to it, are deleted too.`}>Delete class</Submit>
              </ActionForm>
            </div>
          );
        })}
      </div>
      {!(cls ?? []).length && <Empty>No classes yet.</Empty>}
      <div className="card sec">
        <h2>Create a class</h2>
        <ActionForm action={saveClass.bind(null, null)} className="form" reset>
          <label className="f">Class name<input name="name" required placeholder="e.g. 12MEX1" /></label>
          <label className="f">Course<select name="course_id"><option value="">None</option>{courseOpts}</select></label>
          <label className="f">Teacher<select name="teacher_id"><option value="">Assign later</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label>
          <div style={{ alignSelf: 'end' }}><Submit>Create class</Submit></div>
        </ActionForm>
      </div>
    </>
  );
}
