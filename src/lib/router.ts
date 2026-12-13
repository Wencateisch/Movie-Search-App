import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'search'; query: string; filter?: string; genre?: string; language?: string }
  | { name: 'movie'; id: number }
  | { name: 'person'; id: number }
  | { name: 'collection'; id: number }
  | { name: 'industry'; slug: string }
  | { name: 'watchlist' }
  | { name: 'settings' };

const listeners = new Set<() => void>();
const scrollPositions = new Map<string, number>();

let restoreOnNext = false;
let skipScrollOnNext = false;
let tracking = false;

/** Parse an id segment; anything that is not a positive integer means “home”. */
function movieRoute(name: 'movie' | 'person' | 'collection', segment: string | undefined): Route {
  const id = Number(segment);
  if (!Number.isInteger(id) || id <= 0) return { name: 'home' };
  return { name, id } as Route;
}

export function parseHash(hash: string): { route: Route; key: string } {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart ?? '');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);

  let route: Route;
  switch (segments[0]) {
    case 'search':
      route = {
        name: 'search',
        query: params.get('q') ?? '',
        filter: params.get('type') ?? undefined,
        genre: params.get('genre') ?? undefined,
        language: params.get('lang') ?? undefined,
      };
      break;
    case 'movie':
      route = movieRoute('movie', segments[1]);
      break;
    case 'person':
      route = movieRoute('person', segments[1]);
      break;
    case 'collection':
      route = movieRoute('collection', segments[1]);
      break;
    case 'industry':
      route = segments[1] ? { name: 'industry', slug: segments[1] } : { name: 'industry', slug: 'indian' };
      break;
    // `/india` is the friendly entry point used by the tab bar.
    case 'india':
      route = { name: 'industry', slug: 'indian' };
      break;
    case 'watchlist':
      route = { name: 'watchlist' };
      break;
    case 'settings':
      route = { name: 'settings' };
      break;
    default:
      route = { name: 'home' };
  }
  return { route, key: raw };
}

export function currentRouteKey(): string {
  return window.location.hash.replace(/^#/, '') || '/';
}

function emit() {
  listeners.forEach((listener) => listener());
}

function normalize(path: string): string {
  const raw = path.startsWith('#') ? path.slice(1) : path;
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function useRoute(): Route {
  const [state, setState] = useState(() => parseHash(window.location.hash).route);
  useEffect(() => {
    const update = () => setState(parseHash(window.location.hash).route);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return state;
}

export function navigate(path: string, options: { replace?: boolean; keepScroll?: boolean } = {}) {
  const target = normalize(path);
  const hash = `#${target}`;
  const from = currentRouteKey();
  scrollPositions.set(from, window.scrollY);

  if (hash === `#${from}`) {
    if (!options.keepScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    emit();
    return;
  }

  if (options.keepScroll) skipScrollOnNext = true;
  if (options.replace) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, '', url);
    emit();
  } else {
    window.location.hash = hash;
  }
}

export function navigateBack(fallback = '/') {
  scrollPositions.set(currentRouteKey(), window.scrollY);
  if (window.history.length > 1) {
    window.history.back();
  } else {
    navigate(fallback, { replace: true });
  }
}

/** Called once by the shell; keeps a scroll memory for every visited screen. */
export function startScrollTracking() {
  if (tracking) return () => undefined;
  tracking = true;
  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      scrollPositions.set(currentRouteKey(), window.scrollY);
      frame = 0;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    window.removeEventListener('scroll', onScroll);
    tracking = false;
  };
}

/** Applies the right scroll behaviour after a route change. */
export function applyScrollIntent(key: string) {
  if (skipScrollOnNext) {
    skipScrollOnNext = false;
    restoreOnNext = false;
    return;
  }
  const shouldRestore = restoreOnNext;
  restoreOnNext = false;
  const target = shouldRestore ? (scrollPositions.get(key) ?? 0) : 0;
  requestAnimationFrame(() => {
    window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    // Browser back/forward: bring the previous scroll offset back.
    restoreOnNext = true;
  });
}

export function searchHref(query: string, type?: string, genre?: string, language?: string) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (type) params.set('type', type);
  if (genre) params.set('genre', genre);
  if (language) params.set('lang', language);
  const suffix = params.toString();
  return `/search${suffix ? `?${suffix}` : ''}`;
}

export function subscribeRoute(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function routeTitle(route: Route): string {
  switch (route.name) {
    case 'search':
      return 'Search';
    case 'watchlist':
      return 'Watchlist';
    case 'settings':
      return 'Settings';
    case 'person':
      return 'Person';
    case 'movie':
      return 'Film';
    case 'collection':
      return 'Collection';
    case 'industry':
      return 'Indian cinema';
    default:
      return 'MovieSearch';
  }
}
