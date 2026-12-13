import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Temporary links (1 hour) to photos of student working. */
export async function signedUrls(sb: SupabaseClient, paths: (string | null)[]) {
  const list = [...new Set(paths.filter(Boolean) as string[])];
  if (!list.length) return new Map<string, string>();
  const { data } = await sb.storage.from('submissions').createSignedUrls(list, 3600);
  return new Map<string, string>((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path as string, d.signedUrl as string]));
}
