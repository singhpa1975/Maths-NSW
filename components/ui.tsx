import Link from 'next/link';

export const Bar = ({ pct }: { pct: number }) => (
  <div className="bar" role="img" aria-label={`${pct}%`}><i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>
);

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map(([label, href], i) => (
        <span key={i} className="row" style={{ gap: 6 }}>
          {href ? <Link href={href}>{label}</Link> : <span>{label}</span>}
          {i < items.length - 1 && <span aria-hidden="true">›</span>}
        </span>
      ))}
    </nav>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => <div className="empty">{children}</div>;

export function PageHead({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 22 }}>
      {kicker && <p className="kick">{kicker}</p>}
      <h1>{title}</h1>
      {children && <div className="mut" style={{ maxWidth: 680 }}>{children}</div>}
    </div>
  );
}
