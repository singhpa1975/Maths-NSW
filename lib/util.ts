export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Lesson text: blank lines split paragraphs, "## " starts a heading, "- " lines make a list. Maths stays as $…$ for KaTeX. */
export function lessonHtml(src: string) {
  return String(src || '')
    .split(/\n\s*\n/)
    .map((block) => {
      const b = block.trim();
      if (!b) return '';
      const lines = b.split('\n');
      const out: string[] = [];
      let rest = lines;
      if (lines[0].startsWith('## ')) {
        out.push(`<h3>${esc(lines[0].slice(3))}</h3>`);
        rest = lines.slice(1);
      }
      if (!rest.length) return out.join('');
      if (rest.every((l) => l.trim().startsWith('- '))) out.push(`<ul>${rest.map((l) => `<li>${esc(l.trim().slice(2))}</li>`).join('')}</ul>`);
      else out.push(`<p>${esc(rest.join(' '))}</p>`);
      return out.join('');
    })
    .join('');
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmtDate = (s?: string | null) => {
  if (!s) return '';
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
};
export const topicLabel = (t?: { code: string; name: string } | null) => (t ? (t.code ? `${t.code} ` : '') + t.name : '');

/** Turns a YouTube or Vimeo link into an embeddable player URL; returns null for other links. */
export function embedUrl(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {}
  return null;
}
export const safeUrl = (u: string) => (/^https?:\/\//i.test(u || '') ? u : '');
export const mediaUrl = (path: string) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/lesson-media/${path}` : '';

export const GROUPS = ['Years 7–10', 'Year 11', 'Year 12'];
