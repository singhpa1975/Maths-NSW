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
export function MathText({ text, html, as = 'span', className }: { text?: string; html?: string; as?: 'span' | 'div'; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const content = html ?? escapeHtml(text ?? '');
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
