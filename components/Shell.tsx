import Link from 'next/link';
import { Logo } from './Logo';
import { NavTabs } from './NavTabs';
import { BodyRole } from './BodyRole';
import type { Profile } from '@/lib/types';
import { roleLabel } from '@/lib/types';
import { createClient } from '@/lib/supabase/server';

const TABS = {
  admin: [['/admin', 'Overview'], ['/learn', 'Courses & content'], ['/admin/questions', 'Question bank'], ['/admin/accounts', 'Accounts'], ['/admin/classes', 'Classes & teachers']],
  teacher: [['/teacher', 'My classes'], ['/learn', 'Teaching materials'], ['/teacher/assign', 'Assign work'], ['/teacher/marking', 'Marking'], ['/teacher/progress', 'Progress & feedback']],
  student: [['/student', 'My work'], ['/learn', 'Lessons'], ['/student/results', 'Results & feedback']],
} as const;

async function markingCount(teacherId: string) {
  const supabase = await createClient();
  const { data: cls } = await supabase.from('classes').select('id').eq('teacher_id', teacherId);
  if (!cls?.length) return 0;
  const { data: as } = await supabase.from('assignments').select('id').in('class_id', cls.map((c) => c.id));
  if (!as?.length) return 0;
  const { count } = await supabase.from('responses').select('id', { count: 'exact', head: true }).eq('status', 'pending').in('assignment_id', as.map((a) => a.id));
  return count ?? 0;
}

export async function Shell({ me, children }: { me: Profile; children: React.ReactNode }) {
  const badge = me.role === 'teacher' ? await markingCount(me.id) : 0;
  const tabs = TABS[me.role].map(([href, label]) => ({ href, label, badge: href === '/teacher/marking' ? badge : 0 }));
  return (
    <>
      <BodyRole role={me.role} />
      <header className="top">
        <div className="hd">
          <Link href="/" className="brand">
            <Logo />
            <span>Mathematics Learning Platform<small>Years 7–12 · NSW syllabuses</small></span>
          </Link>
          <span className="small mut">{me.full_name} · {roleLabel[me.role]}</span>
          <Link href="/account" className="btn quiet">Account</Link>
          <form action="/auth/signout" method="post"><button className="btn ghost">Sign out</button></form>
        </div>
      </header>
      <div className="band"><div className="in">
        <NavTabs tabs={tabs} label={`${roleLabel[me.role]} sections`} />
      </div></div>
      <main>{children}</main>
    </>
  );
}
