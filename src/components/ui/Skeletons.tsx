import type { ReactNode } from 'react';
import { Film } from 'lucide-react';

export function PosterSkeleton() {
  return (
    <div>
      <div className="skeleton poster-skeleton" />
      <div className="skeleton meta-skeleton" />
      <div className="skeleton meta-skeleton meta-skeleton--short" />
    </div>
  );
}

export function RailSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="rail">
      <div className="rail__track">
        {Array.from({ length: count }).map((_, index) => (
          <div className="rail__item" key={index}>
            <PosterSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="media-grid">
      {Array.from({ length: count }).map((_, index) => (
        <PosterSkeleton key={index} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  orbIcon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  orbIcon?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty__orb">{orbIcon ?? <Film size={26} strokeWidth={1.4} />}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
      {icon}
    </div>
  );
}
