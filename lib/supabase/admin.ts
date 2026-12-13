import 'server-only';
import { createClient } from '@supabase/supabase-js';

/** Service-role client. Bypasses security rules: only call after checking the caller is an administrator. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set. Add it to your environment variables.');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
