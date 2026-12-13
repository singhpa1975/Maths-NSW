export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
export const int = (fd: FormData, k: string, d = 0) => {
  const n = parseInt(String(fd.get(k) ?? ''), 10);
  return Number.isFinite(n) ? n : d;
};
export const parseNumber = (t: string) => {
  const s = String(t ?? '').trim().replace(/−/g, '-').replace(/\s/g, '');
  if (/^-?\d+(\.\d+)?\/-?\d+(\.\d+)?$/.test(s)) {
    const [a, b] = s.split('/').map(Number);
    return b ? a / b : null;
  }
  if (/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return Number(s);
  return null;
};
