import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PageHead } from '@/components/ui';
import { ActionForm, Submit } from '@/components/ActionForm';
import { bulkCreate, createAccount, deleteAccount, resetPassword, updateAccount } from '../actions';
import { roleLabel, type Profile, type Role } from '@/lib/types';

const ORDER: Role[] = ['admin', 'teacher', 'student'];

export default async function Accounts({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const me = await requireRole('admin');
  const sb = await createClient();
  const [{ data: ps }, { data: cls }, { data: cs }] = await Promise.all([
    sb.from('profiles').select('*').order('full_name'),
    sb.from('classes').select('id, name, teacher_id').order('name'),
    sb.from('class_students').select('class_id, student_id'),
  ]);
  let people = (ps ?? []) as Profile[];
  if (sp.role) people = people.filter((p) => p.role === sp.role);
  if (sp.q) { const q = sp.q.toLowerCase(); people = people.filter((p) => p.full_name.toLowerCase().includes(q) || (p.email ?? '').toLowerCase().includes(q)); }
  people.sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || a.full_name.localeCompare(b.full_name));
  const classesOf = (p: Profile) => (cls ?? []).filter((c) => c.teacher_id === p.id || (cs ?? []).some((x) => x.class_id === c.id && x.student_id === p.id)).map((c) => c.name).join(', ');
  return (
    <>
      <PageHead kicker="Administrator" title="Accounts">Create sign-ins for teachers and students, change roles, reset passwords and remove accounts.</PageHead>
      <div className="split">
        <div className="card">
          <h2>Add one account</h2>
          <ActionForm action={createAccount} className="form" reset>
            <label className="f">Full name<input name="name" required /></label>
            <label className="f">Email<input name="email" type="email" required /></label>
            <label className="f">Role<select name="role" defaultValue="student">{ORDER.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</select></label>
            <label className="f">Class <span>optional</span><select name="class"><option value="">None</option>{(cls ?? []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></label>
            <label className="f wide">Starting password <span>at least 8 characters; they can change it under Account</span><input name="password" type="text" required minLength={8} autoComplete="off" /></label>
            <div><Submit>Create account</Submit></div>
          </ActionForm>
        </div>
        <div className="card">
          <h2>Add many at once</h2>
          <ActionForm action={bulkCreate} className="form" reset>
            <label className="f wide">One person per line: name, email, role, class
              <span>Copy columns straight from a spreadsheet. Role and class are optional (role defaults to student).</span>
              <textarea name="lines" rows={6} placeholder={'Ava Thompson, ava.t@school.nsw.edu.au, student, 7MAT1\nDaniel Okafor, d.okafor@school.nsw.edu.au, teacher, 7MAT1'} required />
            </label>
            <label className="f wide">Starting password for everyone<input name="password" type="text" required minLength={8} autoComplete="off" /></label>
            <div><Submit>Create accounts</Submit></div>
          </ActionForm>
        </div>
      </div>

      <div className="row between sec">
        <h2 style={{ margin: 0 }}>Everyone · {people.length}</h2>
        <form method="get" className="row">
          <select name="role" defaultValue={sp.role ?? ''} aria-label="Filter by role" style={{ width: 'auto' }}><option value="">All roles</option>{ORDER.map((r) => <option key={r} value={r}>{roleLabel[r]}s</option>)}</select>
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Search name or email" style={{ width: 220 }} />
          <button className="btn ghost">Filter</button>
        </form>
      </div>
      <div className="card scroll" style={{ marginTop: 12 }}>
        <table className="stack-t">
          <thead><tr><th>Name</th><th>Role</th><th>Classes</th><th>Manage</th></tr></thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id}>
                <td><b>{p.full_name}</b><br /><span className="small mut">{p.email}</span></td>
                <td>{roleLabel[p.role]}</td>
                <td className="small">{classesOf(p) || '–'}</td>
                <td style={{ minWidth: 260 }}>
                  <details className="edit" style={{ marginTop: 0 }}>
                    <summary>Edit</summary>
                    <ActionForm action={updateAccount.bind(null, p.id)} className="stack">
                      <label className="f">Name<input name="name" defaultValue={p.full_name} required /></label>
                      <label className="f">Role<select name="role" defaultValue={p.role}>{ORDER.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</select></label>
                      <div><Submit>Save</Submit></div>
                    </ActionForm>
                    <ActionForm action={resetPassword.bind(null, p.id)} className="stack" style={{ marginTop: 14 }}>
                      <label className="f">New password<input name="password" type="text" minLength={8} required autoComplete="off" /></label>
                      <div><Submit className="btn ghost">Set password</Submit></div>
                    </ActionForm>
                    {p.id !== me.id && (
                      <ActionForm action={deleteAccount.bind(null, p.id)} style={{ marginTop: 14 }}>
                        <Submit className="btn danger" confirm={`Remove ${p.full_name}'s account and all their work? This cannot be undone.`}>Remove account</Submit>
                      </ActionForm>
                    )}
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
