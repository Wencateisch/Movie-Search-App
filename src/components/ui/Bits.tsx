import type { CSSProperties, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cx, scoreTone } from '../../lib/format';

/** Section actions are in-app routes; keep external links as they are. */
function hashHref(href: string): string {
  if (href.startsWith('#') || /^[a-z]+:/i.test(href)) return href;
  return `#${href}`;
}

export function RatingRing({ value, size = 54 }: { value: number; size?: number }) {
  const clamped = Math.max(0, Math.min(10, value || 0));
  const style = {
    '--pct': clamped * 10,
    '--ring-size': `${size}px`,
    '--tone': `var(--tone-${scoreTone(clamped)})`,
  } as CSSProperties;
  return (
    <div className="ring" style={style} title={`${clamped.toFixed(1)} out of 10 on TMDB`}>
      <span className="ring__value">{clamped.toFixed(1)}</span>
    </div>
  );
}

export function Score({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx('score', className)} data-tone={scoreTone(value)}>
      ★ {value ? value.toFixed(1) : '—'}
    </span>
  );
}

export function Section({
  title,
  subtitle,
  action,
  children,
  className,
  id,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: { label: string; onClick?: () => void; href?: string };
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const actionClass = 'section-head__link';
  return (
    <section className={cx('section', className)} id={id}>
      <div className="section-head">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="section-sub">{subtitle}</p>}
        </div>
        {action &&
          (action.href ? (
            <a className={actionClass} href={hashHref(action.href)} data-ripple>
              {action.label} <ChevronRight size={14} />
            </a>
          ) : (
            <button type="button" className={actionClass} onClick={action.onClick} data-ripple>
              {action.label} <ChevronRight size={14} />
            </button>
          ))}
      </div>
      {children}
    </section>
  );
}
