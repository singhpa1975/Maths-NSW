'use client';
import { useEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';

const opts = {
  delimiters: [
    { left: '$$', right: '$$', display: true },
    { left: '$', right: '$', display: false },
  ],
  throwOnError: false,
};

/** Renders text (escaped) or prepared HTML, then typesets any $…$ maths in it. */
export function MathText({ text, html, as = 'span', className, lines }: { text?: string; html?: string; as?: 'span' | 'div'; className?: string; lines?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const esc = escapeHtml(text ?? '');
  const content = html ?? (lines ? esc.replace(/\r?\n/g, '<br>') : esc);
  useEffect(() => {
    if (ref.current) {
      ref.current.innerHTML = content;
      try { renderMathInElement(ref.current, opts); } catch {}
    }
  }, [content]);
  const Tag = as as 'span';
  return <Tag ref={ref as React.RefObject<HTMLSpanElement>} className={className} dangerouslySetInnerHTML={{ __html: content }} suppressHydrationWarning />;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** A question's text (line breaks kept) and its image, if it has one. `small` shows a thumbnail for lists. */
export function QuestionPrompt({ q, className = 'lesson', small }: { q: { prompt: string; image_path?: string | null }; className?: string; small?: boolean }) {
  const src = q.image_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/lesson-media/${q.image_path}` : '';
  return (
    <>
      {q.prompt && <MathText as="div" className={className} text={q.prompt} lines />}
      {src && (small
        ? <img className="qimg-thumb" src={src} alt="Question image" />
        : <a href={src} target="_blank" rel="noopener noreferrer"><img className="qimg" src={src} alt="Question diagram" /></a>)}
    </>
  );
}
