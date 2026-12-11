import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Quote, Star } from 'lucide-react';
import { useState } from 'react';
import { openLink } from '../../lib/native';
import { imageUrl } from '../../lib/tmdb';
import type { ImageItem, Review } from '../../lib/tmdb-types';
import { formatDate, truncate } from '../../lib/format';
import { MediaImage } from '../ui/MediaImage';

function avatarFor(path: string | null | undefined): string {
  if (!path) return '';
  if (path.includes('gravatar')) return imageUrl(path.replace(/^\//, ''), 'w185');
  return imageUrl(path, 'w185');
}

export function Reviews({ reviews, movieTitle }: { reviews: Review[]; movieTitle: string }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!reviews.length) return null;

  return (
    <section className="detail-section" id="reviews">
      <div className="section-head">
        <div>
          <h2 className="section-title">What people are saying</h2>
          <p className="section-sub">Reviews from the TMDB community · {movieTitle}</p>
        </div>
      </div>
      <div className="review-grid">
        {reviews.slice(0, 4).map((review) => {
          const isOpen = expanded === review.id;
          const long = review.content.length > 460;
          return (
            <article className="review-card glass glass--soft" key={review.id}>
              <header className="review-card__head">
                <span className="avatar review-card__avatar">
                  {avatarFor(review.author_details.avatar_path) ? (
                    <MediaImage
                      src={avatarFor(review.author_details.avatar_path)}
                      alt={review.author}
                      fallbackLabel={(review.author || '?').slice(0, 1)}
                    />
                  ) : (
                    (review.author || '?').slice(0, 1).toUpperCase()
                  )}
                </span>
                <div className="review-card__author">
                  <strong>{review.author_details.name || review.author}</strong>
                  <small>{formatDate(review.created_at)}</small>
                </div>
                {review.author_details.rating ? (
                  <span className="badge badge--accent">
                    <Star size={11} fill="currentColor" strokeWidth={0} />
                    {review.author_details.rating.toFixed(0)}/10
                  </span>
                ) : (
                  <Quote size={16} className="review-card__quote" />
                )}
              </header>
              <p className={`review-card__body ${isOpen ? 'is-open' : ''}`}>
                {isOpen || !long ? review.content : truncate(review.content, 460)}
              </p>
              <footer className="review-card__foot">
                {long && (
                  <button
                    type="button"
                    className="review-card__toggle"
                    onClick={() => setExpanded(isOpen ? null : review.id)}
                  >
                    {isOpen ? 'Show less' : 'Read full review'}
                  </button>
                )}
                <button
                  type="button"
                  className="review-card__toggle"
                  onClick={() => openLink(review.url)}
                >
                  TMDB <ExternalLink size={11} />
                </button>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}

interface GalleryItem {
  path: string;
  kind: 'backdrop' | 'poster';
}

/** A slim "poster wall" used when a film has no reviews: still imagery. */
export function PosterStrip({ posters }: { posters: ImageItem[] }) {
  const [index, setIndex] = useState(0);
  const items: GalleryItem[] = posters.slice(0, 12).map((image) => ({
    path: image.file_path,
    kind: 'poster',
  }));
  if (items.length < 2) return null;

  return (
    <div className="poster-strip">
      <button
        type="button"
        className="poster-strip__nav"
        onClick={() => setIndex((current) => (current - 1 + items.length) % items.length)}
        aria-label="Previous poster"
      >
        <ChevronLeft size={16} />
      </button>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.img
          key={items[index].path}
          src={imageUrl(items[index].path, 'w342')}
          alt=""
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      </AnimatePresence>
      <button
        type="button"
        className="poster-strip__nav"
        onClick={() => setIndex((current) => (current + 1) % items.length)}
        aria-label="Next poster"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
