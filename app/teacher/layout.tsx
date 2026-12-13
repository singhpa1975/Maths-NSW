import { requireRole } from '@/lib/auth';
import { Shell } from '@/components/Shell';

export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await requireRole('teacher');
  return <Shell me={me}>{children}</Shell>;
}
