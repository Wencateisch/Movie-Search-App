import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { registerBackHandler } from '../../lib/native';
import { useBodyLock } from '../../lib/hooks';
import { imageSrcSet, imageUrl, type ImageSize } from '../../lib/tmdb';
import type { ImageItem } from '../../lib/tmdb-types';
import { MediaImage } from '../ui/MediaImage';

interface GalleryItem {
  path: string;
  kind: 'backdrop' | 'poster';
}

export function Gallery({ backdrops, posters, title }: { backdrops: ImageItem[]; posters: ImageItem[]; title: string }) {
  const items: GalleryItem[] = [
    ...backdrops
      .slice()
      .sort((a, b) => b.vote_average - a.vote_average)
      .slice(0, 7)
      .map((image) => ({ path: image.file_path, kind: 'backdrop' as const })),
    ...posters
      .slice()
      .sort((a, b) => b.vote_average - a.vote_average)
      .slice(0, 4)
      .map((image) => ({ path: image.file_path, kind: 'poster' as const })),
  ].slice(0, 9);

  const [active, setActive] = useState<number | null>(null);

  if (items.length < 2) return null;

  return (
    <>
      <div className="gallery-grid">
        {items.slice(0, 5).map((item, index) => (
          <button
            key={`${item.path}-${index}`}
            type="button"
            className={`gallery-tile gallery-tile--${index}`}
            data-kind={item.kind}
            onClick={() => setActive(index)}
            data-ripple
            aria-label={`Open image ${index + 1} of ${items.length}`}
          >
            <MediaImage
              src={imageUrl(item.path, item.kind === 'poster' ? 'w342' : 'w780')}
              srcSet={imageSrcSet(item.path, [
                [780, 'w780' as ImageSize],
                [1280, 'w1280' as ImageSize],
              ])}
              sizes="(max-width: 700px) 45vw, 320px"
              alt={`${title} still ${index + 1}`}
            />
            {index === 4 && items.length > 5 && (
              <span className="gallery-more">
                <Images size={18} /> +{items.length - 5}
              </span>
            )}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {active !== null && (
          <Lightbox
            items={items}
            index={active}
            onIndex={setActive}
            onClose={() => setActive(null)}
            title={title}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
  title,
}: {
  items: GalleryItem[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  title: string;
}) {
  useBodyLock(true);
  const item = items[index];

  const step = useCallback(
    (direction: number) => onIndex((index + direction + items.length) % items.length),
    [index, items.length, onIndex],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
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
  }, [onClose, step]);

  return createPortal(
    <motion.div
      className="lightbox"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image gallery`}
    >
      <button type="button" className="lightbox__close btn btn--icon" onClick={onClose} aria-label="Close gallery">
        <X size={18} />
      </button>
      <div className="lightbox__counter">
        {index + 1} / {items.length}
      </div>
      {items.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--prev"
            onClick={() => step(-1)}
            aria-label="Previous image"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--next"
            onClick={() => step(1)}
            aria-label="Next image"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}
      <motion.div
        key={item.path}
        className="lightbox__stage"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        onDragEnd={(_event, info) => {
          if (info.offset.x < -60) step(1);
          else if (info.offset.x > 60) step(-1);
        }}
      >
        <MediaImage
          src={imageUrl(item.path, 'original')}
          alt={`${title} still ${index + 1}`}
          eager
          className="lightbox__image"
        />
      </motion.div>
      <div className="lightbox__thumbs">
        {items.map((thumb, thumbIndex) => (
          <button
            key={`${thumb.path}-${thumbIndex}`}
            type="button"
            className="lightbox__thumb"
            data-active={thumbIndex === index}
            onClick={() => onIndex(thumbIndex)}
            aria-label={`Go to image ${thumbIndex + 1}`}
          >
            <img src={imageUrl(thumb.path, 'w154')} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </motion.div>,
    document.body,
  );
}
