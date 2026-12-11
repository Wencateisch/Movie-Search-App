import { useSyncExternalStore } from 'react';

/** ------------------------------------------------------------------ */
/** A tiny observable store, persisted to localStorage.                 */
/** ------------------------------------------------------------------ */

type Listener = () => void;

function createPersistedStore<T>(storageKey: string, initial: T) {
  let state: T = initial;
  const listeners = new Set<Listener>();

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<T>;
      state = { ...initial, ...parsed };
    }
  } catch {
    /* corrupted state — fall back to defaults */
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* storage may be blocked in private mode */
    }
  }

  return {
    get: () => state,
    set(patch: Partial<T> | ((current: T) => Partial<T>)) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      persist();
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useStore<T>(store: {
  get: () => T;
  subscribe: (listener: () => void) => () => void;
}): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** ------------------------------------------------------------------ */
/** Settings                                                            */
/** ------------------------------------------------------------------ */

export interface Settings {
  /** ISO-3166-1 region used for streaming availability and certifications. */
  region: string;
  /** TMDB language tag for titles, taglines and overviews. */
  language: string;
  /** Optional personal TMDB key override (kept on this device only). */
  apiKey: string;
  /** Prefer api.tmdb.org (works in regions where the main API is blocked). */
  preferMirror: boolean;
  reduceMotion: boolean;
  haptics: boolean;
  /** Keep a dark cinema look but let the user dial the glass blur up/down. */
  glassIntensity: 'soft' | 'regular' | 'bold';
}

function detectRegion(): string {
  try {
    const lang = navigator.language || 'en-US';
    const parts = lang.split('-');
    if (parts.length > 1) {
      const candidate = parts[parts.length - 1].toUpperCase();
      if (candidate.length === 2) return candidate;
    }
  } catch {
    /* ignore */
  }
  return 'IN';
}

export const settingsStore = createPersistedStore<Settings>('moviesearch.settings.v2', {
  region: detectRegion(),
  language: 'en-US',
  apiKey: '',
  preferMirror: true,
  reduceMotion: false,
  haptics: true,
  glassIntensity: 'regular',
});

export function useSettings(): Settings {
  return useStore(settingsStore);
}

/** ------------------------------------------------------------------ */
/** Watchlist                                                           */
/** ------------------------------------------------------------------ */

export interface SavedMovie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime?: number | null;
  addedAt: number;
}

export interface WatchlistState {
  items: SavedMovie[];
}

export const watchlistStore = createPersistedStore<WatchlistState>('moviesearch.watchlist.v2', {
  items: [],
});

export function useWatchlist(): SavedMovie[] {
  return useStore(watchlistStore).items;
}

export function isSaved(id: number): boolean {
  return watchlistStore.get().items.some((item) => item.id === id);
}

export function toggleSaved(movie: Omit<SavedMovie, 'addedAt'>): boolean {
  const exists = isSaved(movie.id);
  watchlistStore.set((current) => ({
    items: exists
      ? current.items.filter((item) => item.id !== movie.id)
      : [{ ...movie, addedAt: Date.now() }, ...current.items],
  }));
  return !exists;
}

/** ------------------------------------------------------------------ */
/** Recent searches                                                     */
/** ------------------------------------------------------------------ */

export const recentsStore = createPersistedStore<{ items: string[] }>(
  'moviesearch.recents.v1',
  { items: [] },
);

export function useRecentSearches(): string[] {
  return useStore(recentsStore).items;
}

export function rememberSearch(query: string) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return;
  recentsStore.set((current) => ({
    items: [trimmed, ...current.items.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(
      0,
      8,
    ),
  }));
}

export function clearRecentSearches() {
  recentsStore.set({ items: [] });
}

export function removeRecentSearch(query: string) {
  recentsStore.set((current) => ({ items: current.items.filter((item) => item !== query) }));
}

/** ------------------------------------------------------------------ */
/** Recently viewed                                                     */
/** ------------------------------------------------------------------ */

export const recentViewsStore = createPersistedStore<{ items: SavedMovie[] }>(
  'moviesearch.views.v1',
  { items: [] },
);

export function useRecentlyViewed(): SavedMovie[] {
  return useStore(recentViewsStore).items;
}

export function rememberView(movie: Omit<SavedMovie, 'addedAt'>) {
  recentViewsStore.set((current) => ({
    items: [{ ...movie, addedAt: Date.now() }, ...current.items.filter((item) => item.id !== movie.id)].slice(0, 12),
  }));
}

