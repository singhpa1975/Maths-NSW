'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function AccountForm({ name }: { name: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const sb = createClient();
    const { data } = await sb.auth.getUser();
    const full_name = String(fd.get('name')).trim();
    if (full_name && full_name !== name && data.user) {
      const { error } = await sb.from('profiles').update({ full_name }).eq('id', data.user.id);
      if (error) return setMsg({ error: error.message });
    }
    const pw = String(fd.get('password') || '');
    if (pw) {
      if (pw.length < 8) return setMsg({ error: 'Use at least 8 characters for your password.' });
      if (pw !== fd.get('confirm')) return setMsg({ error: 'The two passwords do not match.' });
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) return setMsg({ error: error.message });
    }
    setMsg({ ok: 'Saved.' });
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="f">Your name<input name="name" defaultValue={name} required /></label>
      <label className="f">New password <span>leave blank to keep your current one</span><input name="password" type="password" autoComplete="new-password" /></label>
      <label className="f">Repeat new password<input name="confirm" type="password" autoComplete="new-password" /></label>
      {(msg.ok || msg.error) && <p className={`msg ${msg.error ? 'err' : 'ok'}`}>{msg.ok || msg.error}</p>}
      <div><button className="btn">Save changes</button></div>
    </form>
  );
}
