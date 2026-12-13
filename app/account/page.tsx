import { requireRole } from '@/lib/auth';
import { Shell } from '@/components/Shell';
import { PageHead } from '@/components/ui';
import { AccountForm } from './AccountForm';

export default async function AccountPage() {
  const me = await requireRole();
  return (
    <Shell me={me}>
      <PageHead kicker={me.email ?? ''} title="Your account" />
      <div className="card" style={{ maxWidth: 560 }}><AccountForm name={me.full_name} /></div>
    </Shell>
  );
}
