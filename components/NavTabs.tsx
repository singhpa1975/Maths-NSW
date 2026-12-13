'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavTabs({ tabs, label }: { tabs: { href: string; label: string; badge: number }[]; label: string }) {
  const path = usePathname();
  const active = [...tabs].sort((a, b) => b.href.length - a.href.length).find((t) => path === t.href || path.startsWith(t.href + '/'))?.href;
  return (
    <nav className="sub" aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === active ? 'page' : undefined}>
          {t.label}{t.badge ? <span className="badge">{t.badge}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
