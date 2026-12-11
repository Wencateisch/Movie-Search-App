import { Bookmark, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { EmptyState } from '../components/ui/Skeletons';
import { Sheet } from '../components/ui/Sheet';
import { Segmented } from '../components/ui/Segmented';
import { useDocumentTitle } from '../lib/hooks';
import { watchlistStore, useWatchlist, type SavedMovie } from '../lib/store';
import { haptic } from '../lib/native';
import { useToast } from '../components/ui/Toast';

type Sort = 'added' | 'rating' | 'year' | 'title';

export function WatchlistPage() {
  useDocumentTitle('Watchlist');
  const items = useWatchlist();
  const [sort, setSort] = useState<Sort>('added');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { toast } = useToast();

  const sorted = useMemo(() => {
    const copy = [...items];
    switch (sort) {
      case 'rating':
        return copy.sort((a, b) => b.vote_average - a.vote_average);
      case 'year':
        return copy.sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? ''));
      case 'title':
        return copy.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return copy.sort((a, b) => b.addedAt - a.addedAt);
    }
  }, [items, sort]);

  const clearAll = () => {
    watchlistStore.set({ items: [] });
    setConfirmOpen(false);
    haptic('heavy');
    toast('Watchlist cleared');
  };

  return (
    <div className="page page--with-tabbar watchlist-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Your library</span>
          <h1>Watchlist</h1>
          <p>
            {items.length
              ? `${items.length} film${items.length === 1 ? '' : 's'} saved on this device — available offline.`
              : 'Films you save will wait for you here.'}
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setConfirmOpen(true)}
            data-ripple
          >
            <Trash2 size={14} /> Clear
          </button>
        )}
      </header>

      {items.length === 0 ? (
        <div className="glass watchlist-empty" style={{ borderRadius: 26 }}>
          <EmptyState
            orbIcon={<Bookmark size={26} strokeWidth={1.5} />}
            title="Nothing saved yet"
            description="Tap the bookmark on any poster and it will be waiting here — even when you're offline."
            action={
              <a className="btn btn--primary" href="#/search" data-ripple>
                <Search size={15} /> Find a film
              </a>
            }
          />
        </div>
      ) : (
        <>
          <div className="watchlist-toolbar">
            <Segmented
              items={[
                { value: 'added', label: 'Recent' },
                { value: 'rating', label: 'Rating' },
                { value: 'year', label: 'Year' },
                { value: 'title', label: 'A–Z' },
              ]}
              value={sort}
              onChange={(value) => {
                setSort(value as Sort);
                haptic('light');
              }}
            />
            <div className="watchlist-stats">
              <strong>{items.length}</strong> saved
              <span>
                Average <strong>{(items.reduce((sum, item) => sum + item.vote_average, 0) / items.length).toFixed(1)}</strong>
              </span>
            </div>
          </div>
          <div className="media-grid">
            {sorted.map((movie: SavedMovie, index) => (
              <PosterCard key={movie.id} movie={movie} eager={index < 8} />
            ))}
          </div>
        </>
      )}

      <div className="attribution">
        <span>Saved locally on your device. No account needed.</span>
      </div>

      <Sheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Clear your watchlist?"
        subtitle="This removes every saved film from this device. It cannot be undone."
        footer={
          <div className="filter-actions">
            <button type="button" className="btn btn--glass" onClick={() => setConfirmOpen(false)} data-ripple>
              Keep them
            </button>
            <button type="button" className="btn btn--primary" onClick={clearAll} data-ripple>
              Clear all
            </button>
          </div>
        }
      >
        <p className="muted" style={{ padding: '8px 0 16px', fontSize: 13.5 }}>
          {items.length} film{items.length === 1 ? '' : 's'} will be removed. Your recently viewed list is unaffected.
        </p>
      </Sheet>
    </div>
  );
}
