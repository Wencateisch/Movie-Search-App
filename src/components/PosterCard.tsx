import { Bookmark, BookmarkCheck, Star } from 'lucide-react';
import type { MouseEvent } from 'react';
import { GENRE_FALLBACK, imageSrcSet, imageUrl, type ImageSize } from '../lib/tmdb';
import type { MovieSummary } from '../lib/tmdb-types';
import { formatYear } from '../lib/format';
import { haptic } from '../lib/native';
import { toggleSaved, useWatchlist } from '../lib/store';
import { MediaImage } from './ui/MediaImage';
import { useToast } from './ui/Toast';

interface PosterCardProps {
  movie: Pick<
    MovieSummary,
    'id' | 'title' | 'poster_path' | 'backdrop_path' | 'release_date' | 'vote_average'
  > & { genre_ids?: number[] };
  eager?: boolean;
  showSave?: boolean;
  subtitle?: string;
}

export function PosterCard({ movie, eager = false, showSave = true, subtitle }: PosterCardProps) {
  const watchlist = useWatchlist();
  const saved = watchlist.some((item) => item.id === movie.id);
  const { toast } = useToast();
  const genre = movie.genre_ids?.length ? GENRE_FALLBACK[movie.genre_ids[0]] : undefined;
  const year = formatYear(movie.release_date);
  const sub = subtitle ?? [year !== '—' ? year : null, genre].filter(Boolean).join(' · ');

  const onSave = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const added = toggleSaved({
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date,
      vote_average: movie.vote_average,
    });
    haptic(added ? 'medium' : 'light');
    toast(added ? `Saved “${movie.title}”` : `Removed “${movie.title}”`);
  };

  return (
    <div className="poster-card">
      <a
        className="poster-card__link"
        href={`#/movie/${movie.id}`}
        aria-label={`${movie.title}${year !== '—' ? `, ${year}` : ''}`}
        data-ripple
        onClick={() => haptic('light')}
      >
        <div className="poster">
          <MediaImage
            src={imageUrl(movie.poster_path, 'w342')}
            srcSet={imageSrcSet(movie.poster_path, [
              [342, 'w342' as ImageSize],
              [500, 'w500' as ImageSize],
              [780, 'w780' as ImageSize],
            ])}
            sizes="(max-width: 700px) 45vw, 190px"
            alt={movie.title}
            eager={eager}
          />
          <div className="poster__top">
            {movie.vote_average > 0 && (
              <span className="poster__score">
                <Star size={11} fill="currentColor" strokeWidth={0} />
                {movie.vote_average.toFixed(1)}
              </span>
            )}
          </div>
          <span className="poster__title">{movie.title}</span>
        </div>
        <div className="poster-meta">
          <span className="poster-meta__title">{movie.title}</span>
          <span className="poster-meta__sub">
            <span>{year !== '—' ? year : 'Unreleased'}</span>
            {genre && (
              <>
                <i className="poster-meta__dot" />
                <span>{genre}</span>
              </>
            )}
            {sub && !genre && (
              <>
                <i className="poster-meta__dot" />
                <span>{sub}</span>
              </>
            )}
          </span>
        </div>
      </a>
      {showSave && (
        <button
          type="button"
          className="poster__corner poster__save"
          data-saved={saved}
          onClick={onSave}
          aria-label={saved ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
          aria-pressed={saved}
        >
          {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
        </button>
      )}
    </div>
  );
}
