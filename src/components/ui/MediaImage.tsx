import { Film } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/format';

const MAX_RETRIES = 2;

interface MediaImageProps {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
  fallbackLabel?: string;
  onLoad?: () => void;
}

/**
 * Image with a graceful, never-broken fallback. TMDB occasionally has no
 * artwork; instead of a broken icon we show a quiet film-strip plate.
 */
export function MediaImage({
  src,
  srcSet,
  sizes,
  alt,
  className,
  style,
  eager = false,
  fallbackLabel,
  onLoad,
}: MediaImageProps) {
  const [status, setStatus] = useState<'idle' | 'loaded' | 'error'>(src ? 'idle' : 'error');
  const [attempt, setAttempt] = useState(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A new source always starts with a clean slate (cards get recycled).
  useEffect(() => {
    setAttempt(0);
    setStatus(src ? 'idle' : 'error');
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [src]);

  const handleError = () => {
    if (attempt < MAX_RETRIES) {
      // Image CDNs hiccup; retry a couple of times before giving up.
      retryTimer.current = setTimeout(() => setAttempt((value) => value + 1), 500 * (attempt + 1));
      return;
    }
    setStatus('error');
  };

  if (!src || status === 'error') {
    return (
      <div
        className={cx('media-fallback', className)}
        style={style}
        role="img"
        aria-label={alt}
      >
        <Film size={22} strokeWidth={1.4} />
        {fallbackLabel && <span>{fallbackLabel}</span>}
      </div>
    );
  }

  // On a retry, skip the srcset (it would resolve back to the failed file)
  // and append a cache-buster so the browser asks the CDN again.
  const retrySrc =
    attempt > 0 ? `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}` : src;

  return (
    <img
      className={className}
      src={retrySrc}
      srcSet={attempt > 0 ? undefined : srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      data-loaded={status === 'loaded'}
      onLoad={() => {
        setStatus('loaded');
        onLoad?.();
      }}
      onError={handleError}
      style={style}
    />
  );
}
