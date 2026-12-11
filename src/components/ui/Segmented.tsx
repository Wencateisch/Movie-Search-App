import { motion } from 'framer-motion';
import { useId } from 'react';
import { cx } from '../../lib/format';

interface SegmentedProps<T extends string> {
  items: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string>({ items, value, onChange, className }: SegmentedProps<T>) {
  const id = useId();
  return (
    <div className={cx('segmented', className)} role="tablist">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            className="segmented__item"
            data-active={active}
            data-ripple
            onClick={() => onChange(item.value)}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${id}`}
                className="segmented__thumb"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              />
            )}
            <span className="segmented__label">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
