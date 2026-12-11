import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbortError } from './tmdb';

/** Async data with abort handling, keep-previous support and manual retry. */
export function useAsync<T>(
  factory: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
  options: { keepPrevious?: boolean; enabled?: boolean } = {},
): {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  retry: () => void;
  setData: (updater: (previous: T | undefined) => T) => void;
} {
  const { keepPrevious = false, enabled = true } = options;
  const [state, setState] = useState<{ data: T | undefined; error: unknown; loading: boolean }>({
    data: undefined,
    error: undefined,
    loading: enabled,
  });
  const [nonce, setNonce] = useState(0);
  const factoryRef = useRef(factory);
  factoryRef.current = factory;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let alive = true;
    setState((previous) => ({
      data: keepPrevious ? previous.data : undefined,
      loading: true,
      error: undefined,
    }));
    factoryRef
      .current(controller.signal)
      .then((data) => {
        if (!alive) return;
        setState({ data, loading: false, error: undefined });
      })
      .catch((error) => {
        if (!alive || isAbortError(error)) return;
        setState((previous) => ({ data: previous.data, loading: false, error }));
      });
    return () => {
      alive = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce, enabled]);

  const retry = useCallback(() => setNonce((value) => value + 1), []);
  const setData = useCallback(
    (updater: (previous: T | undefined) => T) =>
      setState((previous) => ({ ...previous, data: updater(previous.data) })),
    [],
  );

  return { ...state, loading: state.loading && enabled, retry, setData };
}

/** Infinite/paginated loading with a manual trigger. */
export function usePaged<T>(
  loader: (page: number, signal: AbortSignal) => Promise<{ results: T[]; total_pages: number }>,
  deps: unknown[],
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const requestRef = useRef(0);

  const load = useCallback(
    async (nextPage: number, replace: boolean) => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError(null);
      try {
        const data = await loaderRef.current(nextPage, new AbortController().signal);
        if (requestId !== requestRef.current) return;
        setItems((current) => (replace ? data.results : [...current, ...data.results]));
        setPage(nextPage);
        setTotalPages(Math.min(data.total_pages || 1, 500));
      } catch (error) {
        if (requestId !== requestRef.current) return;
        if (!isAbortError(error)) setError(error);
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      return;
    }
    setItems([]);
    void load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled]);

  return {
    items,
    loading,
    error,
    hasMore: page < totalPages,
    loadMore: () => {
      if (!loading && page < totalPages) void load(page + 1, false);
    },
    reload: () => void load(1, true),
  };
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    const beyond = window.matchMedia(query);
    const handler = () => setMatches(beyond.matches);
    handler();
    beyond.addEventListener('change', handler);
    return () => beyond.removeEventListener('change', handler);
  }, [query]);
  return matches;
}

/** Locks body scrolling with nesting support. */
let lockCount = 0;
let previousOverflow = '';

export function useBodyLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    lockCount += 1;
    if (lockCount === 1) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) document.body.style.overflow = previousOverflow;
    };
  }, [locked]);
}

export function useScrollY() {
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        setScrollY(window.scrollY);
        frame = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return scrollY;
}

export function useIntersection<T extends Element>(
  onIntersect: () => void,
  options: IntersectionObserverInit = { rootMargin: '600px 0px' },
) {
  const [node, setNode] = useState<T | null>(null);
  const callback = useRef(onIntersect);
  callback.current = onIntersect;

  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) callback.current();
    }, options);
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node]);

  return setNode;
}

export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} — MovieSearch`;
    return () => {
      document.title = 'MovieSearch — Every film, in focus';
    };
  }, [title]);
}

export function useDebouncedValue<T>(value: T, delay = 320): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useKeyPress(key: string, handler: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;
      if (typing) return;
      if (event.key === key) handler();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, handler]);
}
