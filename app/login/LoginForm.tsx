'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function LoginForm() {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const fd = new FormData(e.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({ email: String(fd.get('email')).trim(), password: String(fd.get('password')) });
    if (error) { setErr('That email and password did not match. Check them and try again.'); setBusy(false); return; }
    router.replace('/');
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="f">Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="f">Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {err && <p className="msg err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
