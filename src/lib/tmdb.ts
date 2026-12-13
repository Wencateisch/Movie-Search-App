import { cacheGet, cacheSet } from './cache';
import { settingsStore } from './store';
import type {
  CollectionDetail,
  Genre,
  MovieDetail,
  MovieSummary,
  Paged,
  PersonCredit,
  PersonDetail,
  RegionInfo,
  SearchPerson,
  WatchProviders,
} from './tmdb-types';

/** ------------------------------------------------------------------ */
/** Configuration                                                       */
/** ------------------------------------------------------------------ */

/**
 * The main API host (api.themoviedb.org) is unreachable from some networks
 * (it has been blocked by several ISPs). TMDB's own mirror `api.tmdb.org`
 * serves the identical API and stays reachable, so we race/prefer it.
 */
const DEFAULT_KEY = 'f7b19bf11253b0ebc77a2b7b62673e3e';
const ENV_KEY = (import.meta.env.VITE_TMDB_API_KEY as string | undefined)?.trim();
const ENV_TOKEN = (import.meta.env.VITE_TMDB_READ_TOKEN as string | undefined)?.trim();
const API_HOSTS = ['https://api.tmdb.org/3', 'https://api.themoviedb.org/3'];
export const IMAGE_BASE = 'https://image.tmdb.org/t/p';
export const APP_VERSION = '1.0.0';

const hostCooldown: Record<string, number> = {};
const inflight = new Map<string, Promise<unknown>>();

const TTL = {
  list: 60 * 60 * 1000,
  detail: 12 * 60 * 60 * 1000,
  person: 24 * 60 * 60 * 1000,
  providers: 30 * 60 * 1000,
  config: 7 * 24 * 60 * 60 * 1000,
} as const;

export class TmdbError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'TmdbError';
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function errorMessage(error: unknown): string {
  if (error instanceof TmdbError) {
    if (error.status === 401) return 'TMDB rejected the API key. Add a valid key in Settings.';
    if (error.status === 404) return 'That title could not be found on TMDB.';
    if (error.status === 429) return 'Too many requests right now. Please try again in a moment.';
    if (error.status >= 500) return 'TMDB is having a moment. Please try again.';
    return error.message;
  }
  if (error instanceof TypeError) {
    return 'No connection. Check your network and try again.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

/** Network activity indicator (used by the top progress shimmer). */
const activityListeners = new Set<(count: number) => void>();
let activityCount = 0;

export function subscribeActivity(listener: (count: number) => void) {
  activityListeners.add(listener);
  return () => {
    activityListeners.delete(listener);
  };
}

function emitActivity() {
  activityListeners.forEach((listener) => listener(activityCount));
}

/** ------------------------------------------------------------------ */
/** Low level request                                                   */
/** ------------------------------------------------------------------ */

function authParams(): Record<string, string> {
  const custom = settingsStore.get().apiKey.trim();
  const key = custom || ENV_KEY || DEFAULT_KEY;
  if (ENV_TOKEN && !custom) return {};
  if (key.startsWith('eyJ')) return {};
  return { api_key: key };
}

function authHeaders(): Record<string, string> {
  const custom = settingsStore.get().apiKey.trim();
  const token = custom.startsWith('eyJ') ? custom : ENV_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function buildUrl(host: string, path: string, params: Record<string, string | number | boolean | undefined>) {
  const url = new URL(host + path);
  const settings = settingsStore.get();
  const all: Record<string, string | number | boolean | undefined> = {
    language: settings.language,
    ...params,
    ...authParams(),
  };
  Object.entries(all).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

function candidateHosts(): string[] {
  const preferMirror = settingsStore.get().preferMirror;
  const hosts = preferMirror ? API_HOSTS : [...API_HOSTS].reverse();
  const now = Date.now();
  const healthy = hosts.filter((host) => (hostCooldown[host] ?? 0) < now);
  return healthy.length > 0 ? healthy : hosts;
}

function combineSignals(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), timeoutMs);
  const onAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    },
  };
}

async function requestJson<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  options: {
    ttl?: number;
    cache?: boolean;
    signal?: AbortSignal;
    timeout?: number;
  } = {},
): Promise<T> {
  const { ttl = TTL.list, cache = true, signal, timeout = 12_000 } = options;
  const cacheKey = `${path}?${new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => [key, String(value)]),
  ).toString()}|${settingsStore.get().language}`;

  if (cache) {
    const hit = cacheGet<T>(cacheKey);
    if (hit !== undefined) return hit;
  }

  /*
   * Only share an in-flight request between callers that cannot cancel.
   * A caller that passes a signal (React effects in StrictMode abort their
   * first run, then mount again) must get its own fetch — otherwise it would
   * receive the *aborted* promise and stay in a loading state forever.
   */
  const pending = inflight.get(cacheKey);
  if (pending && !signal) return pending as Promise<T>;

  // A box lets the cleanup below compare identity without a
  // “used before assigned” warning; the value is set before any finally runs.
  const box: { task?: Promise<T> } = {};

  box.task = (async () => {
    activityCount += 1;
    emitActivity();
    try {
      let lastError: unknown = null;
      for (const host of candidateHosts()) {
        const url = buildUrl(host, path, params);
        const { signal: combined, cleanup } = combineSignals(signal, timeout);
        try {
          const response = await fetch(url, {
            signal: combined,
            headers: { Accept: 'application/json', ...authHeaders() },
          });
          if (!response.ok) {
            if (response.status === 429 && lastError === null) {
              lastError = new TmdbError('Rate limited', 429);
              hostCooldown[host] = Date.now() + 5_000;
              continue;
            }
            throw new TmdbError(
              `TMDB request failed (${response.status})`,
              response.status,
            );
          }
          const data = (await response.json()) as T;
          if (cache) cacheSet(cacheKey, data, ttl);
          return data;
        } catch (error) {
          if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
            throw error;
          }
          if (error instanceof TmdbError && error.status !== 429) throw error;
          lastError = error;
          hostCooldown[host] = Date.now() + 2 * 60 * 1000;
        } finally {
          cleanup();
        }
      }
      throw lastError instanceof Error
        ? lastError
        : new TmdbError('Unable to reach TMDB. Check your connection.');
    } finally {
      activityCount -= 1;
      emitActivity();
      // Only clear the slot if it still belongs to this task; a newer
      // signal-carrying request may have replaced it in the meantime.
      if (inflight.get(cacheKey) === box.task) inflight.delete(cacheKey);
    }
  })();

  if (!signal) inflight.set(cacheKey, box.task);
  return box.task;
}

/** ------------------------------------------------------------------ */
/** Image helpers                                                       */
/** ------------------------------------------------------------------ */

export type ImageSize =
  | 'w45'
  | 'w92'
  | 'w154'
  | 'w185'
  | 'w300'
  | 'w342'
  | 'w500'
  | 'w780'
  | 'w1280'
  | 'original';

export function imageUrl(path: string | null | undefined, size: ImageSize = 'w500'): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${IMAGE_BASE}/${size}${path}`;
}

export function imageSrcSet(
  path: string | null | undefined,
  entries: Array<[number, ImageSize]>,
): string | undefined {
  if (!path) return undefined;
  return entries.map(([width, size]) => `${imageUrl(path, size)} ${width}w`).join(', ');
}

export function profileUrl(path: string | null | undefined, size: ImageSize = 'w185') {
  return imageUrl(path, size);
}

export function providerLogoUrl(path: string | null | undefined) {
  return imageUrl(path, 'w92');
}

export function youtubeThumb(key: string) {
  return `https://i.ytimg.com/vi/${key}/hqdefault.jpg`;
}

/** ------------------------------------------------------------------ */
/** Public API                                                          */
/** ------------------------------------------------------------------ */

export function getTrending(window: 'day' | 'week' = 'week'): Promise<Paged<MovieSummary>> {
  return requestJson<Paged<MovieSummary>>(`/trending/movie/${window}`, {});
}

export function getMovieList(
  category: 'popular' | 'top_rated' | 'now_playing' | 'upcoming',
  page = 1,
): Promise<Paged<MovieSummary>> {
  return requestJson<Paged<MovieSummary>>(`/movie/${category}`, { page });
}

export interface DiscoverParams {
  page?: number;
  with_genres?: string;
  sort_by?: string;
  'vote_average.gte'?: number;
  'vote_average.lte'?: number;
  'vote_count.gte'?: number;
  'primary_release_date.gte'?: string;
  'primary_release_date.lte'?: string;
  with_watch_providers?: string;
  watch_region?: string;
  with_original_language?: string;
  with_origin_country?: string;
  /** Biases popularity ordering; also required by `with_release_type`. */
  region?: string;
  /** 1 premiere, 2 limited theatrical, 3 theatrical, 4 digital, 5 physical, 6 TV. */
  with_release_type?: string;
}

export function discoverMovies(params: DiscoverParams): Promise<Paged<MovieSummary>> {
  return requestJson<Paged<MovieSummary>>('/discover/movie', {
    include_adult: false,
    page: params.page ?? 1,
    ...params,
  });
}

export function searchMovies(query: string, page = 1, signal?: AbortSignal): Promise<Paged<MovieSummary>> {
  return requestJson<Paged<MovieSummary>>(
    '/search/movie',
    { query, page, include_adult: false },
    { ttl: 10 * 60 * 1000, signal },
  );
}

export function searchMulti(query: string, page = 1, signal?: AbortSignal): Promise<Paged<MovieSummary | SearchPerson>> {
  return requestJson<Paged<MovieSummary | SearchPerson>>(
    '/search/multi',
    { query, page, include_adult: false },
    { ttl: 10 * 60 * 1000, signal },
  );
}

export function searchPeople(query: string, page = 1, signal?: AbortSignal): Promise<Paged<SearchPerson>> {
  return requestJson<Paged<SearchPerson>>(
    '/search/person',
    { query, page, include_adult: false },
    { ttl: 10 * 60 * 1000, signal },
  );
}

export function getMovie(id: number, signal?: AbortSignal): Promise<MovieDetail> {
  return requestJson<MovieDetail>(
    `/movie/${id}`,
    {
      append_to_response:
        'credits,videos,images,similar,recommendations,reviews,keywords,release_dates,external_ids',
      include_image_language: `${settingsStore.get().language.split('-')[0]},en,null`,
      include_video_language: `${settingsStore.get().language.split('-')[0]},en,null`,
    },
    { ttl: TTL.detail, signal },
  );
}

export function getMovieProviders(id: number, region: string): Promise<WatchProviders> {
  return requestJson<WatchProviders>(
    `/movie/${id}/watch/providers`,
    // Including the region keeps the cache key correct even though the
    // endpoint returns every region at once.
    { region },
    { ttl: TTL.providers },
  ).then((data) => {
    // The endpoint returns every region; trim to the requested one plus a
    // fallback so the payload we cache stays small.
    const results: WatchProviders['results'] = {};
    if (data.results?.[region]) results[region] = data.results[region];
    if (data.results?.US && region !== 'US') results.US = data.results.US;
    return { id: data.id, results };
  });
}

export function getPerson(id: number, signal?: AbortSignal): Promise<PersonDetail> {
  return requestJson<PersonDetail>(
    `/person/${id}`,
    { append_to_response: 'combined_credits,external_ids,images' },
    { ttl: TTL.person, signal },
  );
}

/** Just the filmography — cheaper than the full person payload. */
export function getPersonCredits(
  id: number,
  signal?: AbortSignal,
): Promise<{ cast: PersonCredit[]; crew: PersonCredit[] }> {
  return requestJson<{ cast: PersonCredit[]; crew: PersonCredit[] }>(
    `/person/${id}/combined_credits`,
    {},
    { ttl: TTL.person, signal },
  );
}

export function getMovieCreditsOnly(id: number, signal?: AbortSignal) {
  return requestJson<MovieDetail>(
    `/movie/${id}`,
    { append_to_response: 'credits,external_ids' },
    { ttl: TTL.detail, signal },
  );
}

export function getCollection(id: number): Promise<CollectionDetail> {
  return requestJson<CollectionDetail>(`/collection/${id}`, {}, { ttl: TTL.detail });
}

export function getGenres(): Promise<{ genres: Genre[] }> {
  return requestJson<{ genres: Genre[] }>('/genre/movie/list', {}, { ttl: TTL.config });
}

export function getRegions(): Promise<{ results: RegionInfo[] }> {
  return requestJson<{ results: RegionInfo[] }>(
    '/watch/providers/regions',
    {},
    { ttl: TTL.config, cache: false },
  );
}

export function getPopularPeople(): Promise<Paged<SearchPerson>> {
  return requestJson<Paged<SearchPerson>>('/person/popular', {}, { ttl: TTL.list });
}

/** ------------------------------------------------------------------ */
/** Small domain helpers                                                */
/** ------------------------------------------------------------------ */

/** Prefer an official English YouTube trailer, then any trailer, then teaser. */
export function pickVideos(detail: MovieDetail) {
  const videos = (detail.videos?.results ?? []).filter(
    (video) => video.site === 'YouTube' && video.key,
  );
  const score = (type: string) => {
    if (type === 'Trailer') return 0;
    if (type === 'Teaser') return 1;
    if (type === 'Clip') return 2;
    if (type === 'Featurette') return 3;
    return 4;
  };
  return [...videos].sort((a, b) => {
    const lang = settingsStore.get().language.split('-')[0];
    const langScore = (video: typeof a) => (video.iso_639_1 === lang ? 0 : video.iso_639_1 === 'en' ? 1 : 2);
    return (
      score(a.type) - score(b.type) ||
      Number(b.official) - Number(a.official) ||
      langScore(a) - langScore(b) ||
      new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
  });
}

export function bestTrailer(detail: MovieDetail) {
  return pickVideos(detail).find((video) => video.type === 'Trailer' || video.type === 'Teaser');
}

/** Regional age rating, falling back to the US, then to the strictest found. */
export function certificationFor(detail: MovieDetail, region: string): string | null {
  const countries = detail.release_dates?.results ?? [];
  const pick = (iso: string) => {
    const country = countries.find((entry) => entry.iso_3166_1 === iso);
    return country?.release_dates.find((entry) => entry.certification?.trim())?.certification?.trim();
  };
  return pick(region) ?? pick('US') ?? null;
}

export function regionalRelease(detail: MovieDetail, region: string): string | null {
  const countries = detail.release_dates?.results ?? [];
  const country = countries.find((entry) => entry.iso_3166_1 === region);
  const entries = country?.release_dates ?? [];
  const theatrical = entries.find((entry) => entry.type === 3) ?? entries[0];
  return theatrical?.release_date ?? detail.release_date ?? null;
}

export const GENRE_FALLBACK: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};
