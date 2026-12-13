import { ArrowRight, ChevronDown, Clapperboard, Info, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { RegionSheet } from '../components/PickerSheets';
import { Section } from '../components/ui/Bits';
import { EmptyState, GridSkeleton, RailSkeleton } from '../components/ui/Skeletons';
import { useAsync, useDocumentTitle, useIntersection, usePaged } from '../lib/hooks';
import { countryName, flagEmoji } from '../lib/format';
import { INDUSTRIES, findIndustry } from '../lib/industries';
import { discoverMovies, errorMessage } from '../lib/tmdb';
import type { MovieSummary } from '../lib/tmdb-types';
import { settingsStore, useSettings } from '../lib/store';
import { haptic } from '../lib/native';
import { searchHref } from '../lib/router';

type Sort = 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc' | 'revenue.desc';

const SORTS: Array<{ value: Sort; label: string }> = [
  { value: 'popularity.desc', label: 'Popular' },
  { value: 'vote_average.desc', label: 'Top rated' },
  { value: 'primary_release_date.desc', label: 'Newest' },
  { value: 'revenue.desc', label: 'Box office' },
];

const today = () => new Date().toISOString().slice(0, 10);

export function IndustryPage({ slug }: { slug: string }) {
  const industry = findIndustry(slug);
  const settings = useSettings();
  const [sort, setSort] = useState<Sort>('popularity.desc');
  const [regionOpen, setRegionOpen] = useState(false);
  useDocumentTitle(
    industry
      ? industry.language
        ? `${industry.name} cinema`
        : 'Indian cinema'
      : 'Indian cinema',
  );

  // Telugu, Tamil, … are queried by language; "All Indian" by origin country so
  // films whose language TMDB has not recorded still appear.
  const scope = useMemo(
    () =>
      industry?.language
        ? { with_original_language: industry.language }
        : { with_origin_country: 'IN' },
    [industry],
  );

  const listKey = industry ? `${industry.slug}-${sort}-${settings.region}` : 'none';

  const films = usePaged<MovieSummary>(
    (page) =>
      discoverMovies({
        ...scope,
        region: settings.region,
        sort_by: sort,
        page,
        'vote_count.gte': sort === 'vote_average.desc' ? 50 : undefined,
        'vote_average.gte': sort === 'vote_average.desc' ? 5 : undefined,
        'primary_release_date.lte': sort === 'primary_release_date.desc' ? today() : undefined,
      }),
    [listKey],
    { enabled: Boolean(industry) },
  );

  const topRated = useAsync(
    () =>
      discoverMovies({
        ...scope,
        region: settings.region,
        sort_by: 'vote_average.desc',
        'vote_count.gte': 150,
        'vote_average.gte': 6.5,
        page: 1,
      }),
    [industry?.slug, settings.region],
    { enabled: Boolean(industry) },
  );

  const fresh = useAsync(
    () =>
      discoverMovies({
        ...scope,
        region: settings.region,
        sort_by: 'primary_release_date.desc',
        'vote_count.gte': 1,
        'primary_release_date.lte': today(),
        page: 1,
      }),
    [industry?.slug, settings.region],
    { enabled: Boolean(industry) },
  );

  const sentinelRef = useIntersection<HTMLDivElement>(() => {
    if (films.hasMore && !films.loading) films.loadMore();
  });

  if (!industry) {
    return (
      <div className="page page--with-tabbar industry-page">
        <div className="page-head">
          <span className="eyebrow">Indian cinema</span>
          <h1>That industry is not here yet</h1>
          <p>Pick one of the industries below to keep browsing.</p>
        </div>
        <div className="chips chips--wrap">
          {INDUSTRIES.map((item) => (
            <a key={item.slug} className="chip" href={`#/industry/${item.slug}`} data-ripple>
              {item.name}
            </a>
          ))}
        </div>
      </div>
    );
  }

  const topFilms = topRated.data?.results ?? [];
  const freshFilms = fresh.data?.results ?? [];

  return (
    <div className="page page--with-tabbar industry-page">
      <header className="industry-hero glass">
        <div className="industry-hero__glyph" aria-hidden="true">
          {industry.native.slice(0, 2)}
        </div>
        <div className="industry-hero__body">
          <span className="eyebrow">
            <Clapperboard size={13} /> Indian cinema
          </span>
          <h1 className="industry-hero__title">
            <span className="industry-native" lang="und">
              {industry.native}
            </span>
            <span className="industry-hero__name">{industry.name}</span>
          </h1>
          <p className="industry-hero__blurb">{industry.blurb}</p>
          <div className="industry-hero__meta">
            <button
              type="button"
              className="region-button"
              onClick={() => setRegionOpen(true)}
              data-ripple
            >
              <span className="region-button__flag">{flagEmoji(settings.region)}</span>
              <span>{countryName(settings.region)}</span>
              <ChevronDown size={14} />
            </button>
            {settings.region !== 'IN' && (
              <button
                type="button"
                className="chip chip--sm"
                onClick={() => {
                  settingsStore.set({ region: 'IN' });
                  haptic('medium');
                }}
                data-ripple
              >
                Use India
              </button>
            )}
            <span className="industry-hero__hint">
              Availability and age ratings follow this country.
            </span>
          </div>
        </div>
      </header>

      <nav className="chips chips--wrap industry-switch" aria-label="Industries">
        {INDUSTRIES.map((item) => (
          <a
            key={item.slug}
            className="chip"
            data-active={item.slug === industry.slug}
            href={`#/industry/${item.slug}`}
            onClick={() => haptic('light')}
            data-ripple
          >
            {item.name}
          </a>
        ))}
      </nav>

      {topRated.loading && !topFilms.length ? (
        <section className="section">
          <div className="rail-head-skeleton" />
          <RailSkeleton count={6} />
        </section>
      ) : topFilms.length > 0 ? (
        <Section
          title="The essential list"
          subtitle={`Highest-rated ${industry.adjective} films, weighted by how many people have rated them`}
        >
          <div className="rail">
            <div className="rail__track">
              {topFilms.slice(0, 14).map((movie, index) => (
                <div className="rail__item" key={movie.id}>
                  <PosterCard movie={movie} eager={index < 4} />
                </div>
              ))}
            </div>
          </div>
        </Section>
      ) : null}

      {freshFilms.length > 0 && (
        <Section title="Just released" subtitle={`The newest ${industry.adjective} releases`}>
          <div className="rail">
            <div className="rail__track">
              {freshFilms.slice(0, 14).map((movie) => (
                <div className="rail__item" key={movie.id}>
                  <PosterCard movie={movie} />
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              {industry.language ? `Every ${industry.adjective} film` : 'Every Indian film'}
            </h2>
            <p className="section-sub">
              {industry.language
                ? `Films whose original language is ${industry.adjective}`
                : 'All languages, ordered by the option you pick'}
            </p>
          </div>
          <a
            className="section-head__link"
            href={`#${searchHref('', 'movies', undefined, industry.language ?? undefined)}`}
          >
            Search within <ArrowRight size={13} />
          </a>
        </div>

        <div className="industry-sorts">
          {SORTS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="chip chip--sm"
              data-active={sort === option.value}
              onClick={() => {
                setSort(option.value);
                haptic('light');
              }}
              data-ripple
            >
              {option.label}
            </button>
          ))}
        </div>

        {films.error ? (
          <EmptyState
            title="Could not load these films"
            description={errorMessage(films.error)}
            action={
              <button type="button" className="btn btn--glass" onClick={films.reload} data-ripple>
                Try again
              </button>
            }
          />
        ) : films.loading && !films.items.length ? (
          <GridSkeleton count={12} />
        ) : films.items.length ? (
          <>
            <div className="media-grid">
              {films.items.map((movie, index) => (
                <PosterCard key={movie.id} movie={movie} eager={index < 6} />
              ))}
            </div>
            <div ref={sentinelRef} className="load-more">
              {films.hasMore ? (
                <button
                  type="button"
                  className={`btn btn--glass ${films.loading ? 'is-loading' : ''}`}
                  onClick={films.loadMore}
                  disabled={films.loading}
                  data-ripple
                >
                  {films.loading ? <span className="spinner" /> : null}
                  {films.loading ? 'Loading more' : 'Load more films'}
                </button>
              ) : (
                <span className="muted">That’s everything we found.</span>
              )}
            </div>
          </>
        ) : (
          <EmptyState
            title={`No ${industry.adjective} films here yet`}
            description="Try another sort, or search for a title directly."
            icon={<Info size={22} />}
            action={
              <button
                type="button"
                className="btn btn--glass"
                onClick={() => {
                  setSort('popularity.desc');
                  films.reload();
                }}
                data-ripple
              >
                Reset the list
              </button>
            }
          />
        )}
      </section>

      <p className="industry-footnote">
        <Sparkles size={13} /> Films such as {industry.hallmarks} are a good place to start. Metadata
        comes from TMDB; region availability from JustWatch.
      </p>

      <RegionSheet open={regionOpen} onClose={() => setRegionOpen(false)} />
    </div>
  );
}
