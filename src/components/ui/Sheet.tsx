import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useBodyLock } from '../../lib/hooks';
import { registerBackHandler } from '../../lib/native';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** `wide` is for media-heavy content such as trailers and galleries. */
  variant?: 'default' | 'wide' | 'full';
  hideClose?: boolean;
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  variant = 'default',
  hideClose = false,
}: SheetProps) {
  const controls = useDragControls();
  const bodyRef = useRef<HTMLDivElement>(null);

  useBodyLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    const unregister = registerBackHandler(() => {
      onClose();
      return true;
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unregister();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) bodyRef.current?.scrollTo({ top: 0 });
  }, [open]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
          <motion.div
            className={`sheet sheet--${variant}`}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : 'Dialog'}
            initial={{ y: '104%' }}
            animate={{ y: 0 }}
            exit={{ y: '104%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34, mass: 0.9 }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={(_event, info) => {
              if (info.offset.y > 110 || info.velocity.y > 780) onClose();
            }}
            style={{ touchAction: 'none' }}
          >
            <div
              className="sheet__drag-zone"
              onPointerDown={(event) => controls.start(event)}
              role="presentation"
            >
              <div className="sheet__grabber" />
              {(title || !hideClose) && (
                <div className="sheet__head">
                  <div className="sheet__titles">
                    {title && <h2>{title}</h2>}
                    {subtitle && <p>{subtitle}</p>}
                  </div>
                  {!hideClose && (
                    <button
                      type="button"
                      className="btn btn--icon btn--sm"
                      onClick={onClose}
                      aria-label="Close"
                      data-ripple
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="sheet__body" ref={bodyRef} style={{ touchAction: 'pan-y' }}>
              {children}
            </div>
            {footer && <div className="sheet__foot">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
