import { ArrowLeft, Layers } from 'lucide-react';
import { useMemo } from 'react';
import { useAmbientStill } from '../components/Ambient';
import { PosterCard } from '../components/PosterCard';
import { MediaImage } from '../components/ui/MediaImage';
import { GridSkeleton, EmptyState } from '../components/ui/Skeletons';
import { useAsync, useDocumentTitle } from '../lib/hooks';
import { errorMessage, getCollection, imageSrcSet, imageUrl, type ImageSize } from '../lib/tmdb';
import { navigateBack } from '../lib/router';

export function CollectionPage({ id }: { id: number }) {
  const { data: collection, loading, error, retry } = useAsync(
    () => getCollection(id),
    [id],
  );
  useDocumentTitle(collection?.name);
  useAmbientStill(collection?.backdrop_path);

  const parts = useMemo(
    () =>
      [...(collection?.parts ?? [])].sort((a, b) =>
        (a.release_date ?? '').localeCompare(b.release_date ?? ''),
      ),
    [collection],
  );

  if (error) {
    return (
      <div className="page" style={{ paddingTop: 110 }}>
        <EmptyState
          title="Collection unavailable"
          description={errorMessage(error)}
          action={
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn--glass" onClick={() => navigateBack('/')} data-ripple>
                <ArrowLeft size={15} /> Back
              </button>
              <button type="button" className="btn btn--primary" onClick={retry} data-ripple>
                Try again
              </button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="collection-page">
      <button type="button" className="detail-back" onClick={() => navigateBack()} aria-label="Back" data-ripple>
        <ArrowLeft size={18} />
      </button>

      <header className="collection-hero">
        <div className="collection-hero__bg">
          <MediaImage
            src={imageUrl(collection?.backdrop_path, 'w1280')}
            srcSet={imageSrcSet(collection?.backdrop_path, [
              [780, 'w780' as ImageSize],
              [1280, 'w1280' as ImageSize],
            ])}
            sizes="100vw"
            alt=""
            eager
          />
        </div>
        <div>
          <span className="eyebrow">
            <Layers size={12} /> Collection
          </span>
          <h1>{collection?.name ?? 'Collection'}</h1>
          {collection?.overview && <p>{collection.overview}</p>}
          <p className="collection-hero__count">
            {parts.length} film{parts.length === 1 ? '' : 's'} · in release order
          </p>
        </div>
      </header>

      <div className="page page--with-tabbar" style={{ paddingTop: 28 }}>
        {loading && !collection ? (
          <GridSkeleton count={6} />
        ) : (
          <div className="media-grid">
            {parts.map((part, index) => (
              <div key={part.id} className="collection-part">
                <span className="collection-part__index">{String(index + 1).padStart(2, '0')}</span>
                <PosterCard movie={part} eager={index < 6} />
              </div>
            ))}
          </div>
        )}
        <div className="attribution">
          <span>Collection data from</span>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
            TMDB
          </a>
        </div>
      </div>
    </div>
  );
}
