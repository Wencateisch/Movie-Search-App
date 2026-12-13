import { ArrowRight, Search as SearchIcon, SlidersHorizontal, Sparkles, TrendingUp, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { PersonCard } from '../components/PersonCard';
import { Segmented } from '../components/ui/Segmented';
import { Sheet } from '../components/ui/Sheet';
import { GridSkeleton, RailSkeleton } from '../components/ui/Skeletons';
import { EmptyState } from '../components/ui/Skeletons';
import { useAsync, useDebouncedValue, useDocumentTitle, useIntersection, usePaged } from '../lib/hooks';
import {
  GENRE_FALLBACK,
  discoverMovies,
  getGenres,
  getPopularPeople,
  getTrending,
  searchMovies,
  searchPeople,
  errorMessage,
} from '../lib/tmdb';
import type { Genre, MovieSummary, SearchPerson } from '../lib/tmdb-types';
import { navigate, searchHref, type Route } from '../lib/router';
import { INDUSTRIES, LANGUAGE_OPTIONS, languageLabel } from '../lib/industries';
import {
  clearRecentSearches,
  removeRecentSearch,
  rememberSearch,
  useRecentSearches,
} from '../lib/store';
import { haptic } from '../lib/native';
import { cx } from '../lib/format';

type Mode = 'all' | 'movies' | 'people';

interface Filters {
  sort: string;
  minRating: number;
  yearFrom: string;
  yearTo: string;
  genre: number | null;
  language: string | null;
}

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Popularity' },
  { value: 'vote_average.desc', label: 'Rating' },
  { value: 'primary_release_date.desc', label: 'Newest' },
  { value: 'revenue.desc', label: 'Box office' },
];

const RATING_OPTIONS = [0, 6, 7, 8, 9];

const DEFAULT_FILTERS: Filters = {
  sort: 'popularity.desc',
  minRating: 0,
  yearFrom: '',
  yearTo: '',
  genre: null,
  language: null,
};

function filterCount(filters: Filters) {
  let count = 0;
  if (filters.minRating) count += 1;
  if (filters.yearFrom || filters.yearTo) count += 1;
  if (filters.genre) count += 1;
  if (filters.language) count += 1;
  if (filters.sort !== DEFAULT_FILTERS.sort) count += 1;
  return count;
}

function matchesFilters(movie: MovieSummary, filters: Filters) {
  if (filters.minRating && movie.vote_average < filters.minRating) return false;
  if (filters.genre && !movie.genre_ids?.includes(filters.genre)) return false;
  if (filters.language && movie.original_language !== filters.language) return false;
  const year = Number(movie.release_date?.slice(0, 4));
  if (filters.yearFrom && year && year < Number(filters.yearFrom)) return false;
  if (filters.yearTo && year && year > Number(filters.yearTo)) return false;
  return true;
}

export function SearchPage({ route }: { route: Extract<Route, { name: 'search' }> }) {
  useDocumentTitle(route.query ? `Search: ${route.query}` : 'Search');
  const [input, setInput] = useState(route.query);
  const debouncedQuery = useDebouncedValue(input, 380).trim();
  const [mode, setMode] = useState<Mode>(
    route.filter === 'movies' || route.filter === 'people' ? route.filter : 'all',
  );
  const [filters, setFilters] = useState<Filters>({
    ...DEFAULT_FILTERS,
    genre: route.genre ? Number(route.genre) : null,
    language: route.language || null,
  });
  const [draft, setDraft] = useState<Filters>(filters);
  const [filterOpen, setFilterOpen] = useState(false);
  const recents = useRecentSearches();
  const inputRef = useRef<HTMLInputElement>(null);

  const query = debouncedQuery;

  useEffect(() => {
    setInput(route.query);
  }, [route.query]);

  useEffect(() => {
    if (!route.genre) return;
    const numeric = Number(route.genre);
    setFilters((current) => (current.genre === numeric ? current : { ...current, genre: numeric }));
  }, [route.genre]);

  useEffect(() => {
    const incoming = route.language || null;
    setFilters((current) => (current.language === incoming ? current : { ...current, language: incoming }));
  }, [route.language]);

  useEffect(() => {
    const desired = searchHref(
      query,
      mode,
      filters.genre ? String(filters.genre) : undefined,
      filters.language ?? undefined,
    );
    const current = `#${window.location.hash.replace(/^#/, '')}`;
    if (current !== `#${desired}`) {
      navigate(desired, { replace: true, keepScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mode, filters.genre, filters.language]);

  const genresQuery = useAsync(() => getGenres(), []);
  const genres: Genre[] = genresQuery.data?.genres ?? [];
  const genreName = filters.genre
    ? (genres.find((genre) => genre.id === filters.genre)?.name ??
      GENRE_FALLBACK[filters.genre] ??
      'Genre')
    : null;

  const discoverParams = useMemo(
    () => ({
      sort_by: filters.sort,
      'vote_average.gte': filters.minRating || undefined,
      'vote_count.gte': filters.minRating ? 40 : undefined,
      'primary_release_date.gte': filters.yearFrom ? `${filters.yearFrom}-01-01` : undefined,
      'primary_release_date.lte': filters.yearTo ? `${filters.yearTo}-12-31` : undefined,
      with_genres: filters.genre ? String(filters.genre) : undefined,
      with_original_language: filters.language ?? undefined,
    }),
    [filters],
  );

  const movieKey = JSON.stringify(discoverParams);

  const movies = usePaged<MovieSummary>(
    (page, signal) =>
      query
        ? searchMovies(query, page, signal)
        : discoverMovies({ ...discoverParams, page }),
    [query, movieKey],
    { enabled: mode !== 'people' },
  );

  const people = usePaged<SearchPerson>(
    (page, signal) => (query ? searchPeople(query, page, signal) : getPopularPeople()),
    [query],
    { enabled: mode === 'people' || (mode === 'all' && query.length > 0) },
  );

  const trending = useAsync(() => getTrending('day'), []);
  const hasQuery = query.length > 0;
  const activeFilters = filterCount(filters);
  const filteredMovies = useMemo(
    () => movies.items.filter((movie) => matchesFilters(movie, filters)),
    [movies.items, filters],
  );

  const showMovies = mode === 'movies' || (mode === 'all' && hasQuery);
  const showPeople = mode === 'people' || (mode === 'all' && hasQuery && people.items.length > 0);

  const primaryLoadMore = mode === 'people' ? people.loadMore : movies.loadMore;
  const primaryHasMore = mode === 'people' ? people.hasMore : movies.hasMore;
  const primaryLoading = mode === 'people' ? people.loading : movies.loading;
  const sentinelRef = useIntersection<HTMLDivElement>(() => {
    if (primaryHasMore && !primaryLoading) primaryLoadMore();
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && document.activeElement !== inputRef.current) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    rememberSearch(input);
    inputRef.current?.blur();
    haptic('light');
  };

  const pickRecent = (value: string) => {
    setInput(value);
    rememberSearch(value);
    haptic('light');
  };

  const openFilters = () => {
    setDraft(filters);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setFilters(draft);
    setFilterOpen(false);
    haptic('medium');
  };

  const resetFilters = () => setDraft(DEFAULT_FILTERS);

  const clearGenre = () => {
    setFilters((current) => ({ ...current, genre: null }));
    navigate(searchHref(query, mode, undefined, filters.language ?? undefined), {
      replace: true,
      keepScroll: true,
    });
  };

  const showDiscovery = !hasQuery && activeFilters === 0 && mode !== 'people';

  return (
    <div className="page page--with-tabbar search-page">
      <header className="page-head search-page__head">
        <div>
          <span className="eyebrow">Explore</span>
          <h1>Find a film</h1>
          <p>Titles, actors and directors — then everything about them.</p>
        </div>
      </header>

      <div className="search-controls">
        <form className="searchbox" role="search" onSubmit={submit}>
          <SearchIcon size={19} className="searchbox__icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search films, actors, directors…"
            aria-label="Search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          {input ? (
            <button
              type="button"
              className="searchbox__clear"
              onClick={() => {
                setInput('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              data-ripple
            >
              <X size={15} />
            </button>
          ) : (
            <kbd className="searchbox__kbd">/</kbd>
          )}
          <button type="submit" className="searchbox__submit" aria-label="Search" data-ripple>
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="search-tools">
          <Segmented
            items={[
              { value: 'all', label: 'All' },
              { value: 'movies', label: 'Films' },
              { value: 'people', label: 'People' },
            ]}
            value={mode}
            onChange={(value) => {
              setMode(value);
              haptic('light');
            }}
          />
          <button
            type="button"
            className="filter-button"
            onClick={openFilters}
            data-ripple
            aria-label="Open filters"
          >
            <SlidersHorizontal size={15} />
            <span>Filters</span>
            {activeFilters > 0 && <i className="filter-count">{activeFilters}</i>}
          </button>
        </div>

        {(activeFilters > 0 || genreName) && (
          <div className="active-filters">
            {genreName && (
              <button type="button" className="chip chip--sm" data-active="true" onClick={clearGenre} data-ripple>
                {genreName} <X size={12} />
              </button>
            )}
            {filters.language && (
              <button
                type="button"
                className="chip chip--sm"
                data-active="true"
                onClick={() => setFilters((current) => ({ ...current, language: null }))}
                data-ripple
              >
                {languageLabel(filters.language) ?? filters.language.toUpperCase()} <X size={12} />
              </button>
            )}
            {filters.minRating > 0 && (
              <button
                type="button"
                className="chip chip--sm"
                data-active="true"
                onClick={() => setFilters((current) => ({ ...current, minRating: 0 }))}
                data-ripple
              >
                {filters.minRating}+ rating <X size={12} />
              </button>
            )}
            {(filters.yearFrom || filters.yearTo) && (
              <button
                type="button"
                className="chip chip--sm"
                data-active="true"
                onClick={() => setFilters((current) => ({ ...current, yearFrom: '', yearTo: '' }))}
                data-ripple
              >
                {filters.yearFrom || '1900'}–{filters.yearTo || 'now'} <X size={12} />
              </button>
            )}
            <button
              type="button"
              className="chip chip--sm"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              data-ripple
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {showDiscovery && (
        <>
          {recents.length > 0 && (
            <section className="section section--tight">
              <div className="section-head">
                <h2 className="section-title">Recent searches</h2>
                <button
                  type="button"
                  className="section-head__link"
                  onClick={() => clearRecentSearches()}
                >
                  Clear
                </button>
              </div>
              <div className="recent-list">
                {recents.map((item) => (
                  <div className="recent-chip" key={item}>
                    <button type="button" className="recent-chip__main" onClick={() => pickRecent(item)} data-ripple>
                      <SearchIcon size={14} />
                      {item}
                    </button>
                    <button
                      type="button"
                      className="recent-chip__remove"
                      aria-label={`Remove ${item}`}
                      onClick={() => removeRecentSearch(item)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="section">
            <div className="section-head">
              <div>
                <h2 className="section-title">
                  <span className="section-title__icon">
                    <TrendingUp size={16} />
                  </span>
                  Trending today
                </h2>
                <p className="section-sub">The films the world is searching for right now</p>
              </div>
            </div>
            {trending.loading && !trending.data ? (
              <RailSkeleton count={6} />
            ) : (
              <div className="rail">
                <div className="rail__track">
                  {(trending.data?.results ?? []).slice(0, 12).map((movie, index) => (
                    <div className="rail__item" key={movie.id}>
                      <PosterCard movie={movie} eager={index < 4} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">Browse genres</h2>
            </div>
            <div className="chips">
              {genres.map((genre) => (
                <a
                  key={genre.id}
                  className="chip"
                  href={`#${searchHref('', 'movies', String(genre.id))}`}
                  data-ripple
                >
                  {genre.name}
                </a>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <div>
                <h2 className="section-title">Indian cinema</h2>
                <p className="section-sub">
                  Telugu, Tamil, Hindi, Malayalam and more — the full catalogue, not a sample
                </p>
              </div>
              <a className="section-head__link" href="#/india" data-ripple>
                Open hub
              </a>
            </div>
            <div className="chips chips--wrap">
              {INDUSTRIES.map((industry) => (
                <a
                  key={industry.slug}
                  className="chip"
                  href={`#/industry/${industry.slug}`}
                  data-ripple
                >
                  <span aria-hidden="true">{industry.native}</span> {industry.name}
                </a>
              ))}
            </div>
          </section>
        </>
      )}

      {mode === 'people' && !hasQuery && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2 className="section-title">People worth following</h2>
              <p className="section-sub">Actors, directors and crews trending on TMDB</p>
            </div>
          </div>
          {people.loading && !people.items.length ? (
            <GridSkeleton count={6} />
          ) : (
            <div className="people-grid">
              {people.items.map((person) => (
                <PersonCard key={person.id} person={person} />
              ))}
            </div>
          )}
        </section>
      )}

      {showMovies && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2 className="section-title">
                {hasQuery
                  ? 'Films'
                  : genreName
                    ? `${genreName} films`
                    : languageLabel(filters.language)
                      ? `${languageLabel(filters.language)} films`
                      : 'Discover films'}
              </h2>
              {!movies.loading && filteredMovies.length > 0 && (
                <p className="section-sub">
                  {hasQuery
                    ? `${filteredMovies.length} matching ${filteredMovies.length === 1 ? 'title' : 'titles'}`
                    : genreName && languageLabel(filters.language)
                      ? `${languageLabel(filters.language)} titles in this genre`
                      : 'Sorted by ' + (SORT_OPTIONS.find((item) => item.value === filters.sort)?.label.toLowerCase() ?? 'popularity')}
                </p>
              )}
            </div>
          </div>

          {movies.error ? (
            <EmptyState
              title="Search is unavailable"
              description={errorMessage(movies.error)}
              action={
                <button type="button" className="btn btn--glass" onClick={movies.reload} data-ripple>
                  Try again
                </button>
              }
            />
          ) : movies.loading && !movies.items.length ? (
            <GridSkeleton count={12} />
          ) : filteredMovies.length ? (
            <>
              <div className="media-grid">
                {filteredMovies.map((movie, index) => (
                  <PosterCard key={movie.id} movie={movie} eager={index < 6} />
                ))}
              </div>
              <div ref={sentinelRef} className="load-more">
                {movies.hasMore ? (
                  <button
                    type="button"
                    className={cx('btn', 'btn--glass', movies.loading && 'is-loading')}
                    onClick={movies.loadMore}
                    disabled={movies.loading}
                    data-ripple
                  >
                    {movies.loading ? <span className="spinner" /> : null}
                    {movies.loading ? 'Loading more' : 'Load more films'}
                  </button>
                ) : (
                  <span className="muted">That’s everything we found.</span>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              title={hasQuery ? `Nothing for “${query}”` : 'No films match those filters'}
              description={
                hasQuery
                  ? 'Check the spelling, try a shorter title, or search for the director instead.'
                  : 'Try relaxing the rating or year filters to see more films.'
              }
              action={
                hasQuery || activeFilters ? (
                  <button
                    type="button"
                    className="btn btn--glass"
                    onClick={() => {
                      setInput('');
                      setFilters(DEFAULT_FILTERS);
                    }}
                    data-ripple
                  >
                    Reset search
                  </button>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      {hasQuery && showPeople && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">People</h2>
            <a className="section-head__link" href={`#${searchHref(query, 'people')}`} data-ripple>
              See all
            </a>
          </div>
          {people.loading && !people.items.length ? (
            <div className="people-grid">
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="person-skeleton" key={index}>
                  <div className="skeleton person-skeleton__photo" />
                  <div className="skeleton meta-skeleton" />
                </div>
              ))}
            </div>
          ) : people.items.length ? (
            <div className="people-grid">
              {people.items.slice(0, 12).map((person) => (
                <PersonCard key={person.id} person={person} />
              ))}
            </div>
          ) : (
            <p className="muted">No people matched “{query}”.</p>
          )}
        </section>
      )}

      {mode === 'all' && !hasQuery && (
        <p className="search-hint">
          <Sparkles size={14} /> Tip: press <kbd>/</kbd> to jump to search, or open Filters to explore by rating and year.
        </p>
      )}

      <Sheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Refine"
        subtitle="Narrow the catalogue until something clicks."
        footer={
          <div className="filter-actions">
            <button type="button" className="btn btn--ghost" onClick={resetFilters} data-ripple>
              Reset
            </button>
            <button type="button" className="btn btn--primary" onClick={applyFilters} data-ripple>
              Show results
            </button>
          </div>
        }
      >
        <div className="filter-group">
          <h4>Sort by</h4>
          <div className="chips">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="chip"
                data-active={draft.sort === option.value}
                onClick={() => setDraft((current) => ({ ...current, sort: option.value }))}
                data-ripple
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Minimum rating</h4>
          <div className="chips">
            {RATING_OPTIONS.map((rating) => (
              <button
                key={rating}
                type="button"
                className="chip"
                data-active={draft.minRating === rating}
                onClick={() => setDraft((current) => ({ ...current, minRating: rating }))}
                data-ripple
              >
                {rating === 0 ? 'Any' : `${rating}+`}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Release years</h4>
          <div className="year-range">
            <label className="field">
              <span className="field__label">From</span>
              <input
                inputMode="numeric"
                placeholder="1950"
                maxLength={4}
                value={draft.yearFrom}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    yearFrom: event.target.value.replace(/\D/g, ''),
                  }))
                }
              />
            </label>
            <span className="year-range__dash">—</span>
            <label className="field">
              <span className="field__label">To</span>
              <input
                inputMode="numeric"
                placeholder="2026"
                maxLength={4}
                value={draft.yearTo}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    yearTo: event.target.value.replace(/\D/g, ''),
                  }))
                }
              />
            </label>
          </div>
        </div>

        <div className="filter-group">
          <h4>Genre</h4>
          <div className="chips chips--wrap">
            <button
              type="button"
              className="chip"
              data-active={!draft.genre}
              onClick={() => setDraft((current) => ({ ...current, genre: null }))}
              data-ripple
            >
              Any
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                type="button"
                className="chip"
                data-active={draft.genre === genre.id}
                onClick={() => setDraft((current) => ({ ...current, genre: genre.id }))}
                data-ripple
              >
                {genre.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Original language</h4>
          <p className="filter-hint">
            Telugu films are tagged <code>te</code> by TMDB, so this narrows the whole catalogue
            rather than a curated list.
          </p>
          <div className="chips chips--wrap">
            <button
              type="button"
              className="chip"
              data-active={!draft.language}
              onClick={() => setDraft((current) => ({ ...current, language: null }))}
              data-ripple
            >
              Any
            </button>
            {LANGUAGE_OPTIONS.map((option) => (
              <button
                key={option.code}
                type="button"
                className="chip"
                data-active={draft.language === option.code}
                onClick={() => setDraft((current) => ({ ...current, language: option.code }))}
                data-ripple
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
