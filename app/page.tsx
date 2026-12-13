import { redirect } from 'next/navigation';
import { getProfile, homeFor } from '@/lib/auth';

export default async function Home() {
  const me = await getProfile();
  redirect(me ? homeFor(me.role) : '/login');
}
