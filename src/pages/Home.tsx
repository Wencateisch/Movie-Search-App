import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Bookmark, BookmarkCheck, Dices, Info, Play, Search, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { Section } from '../components/ui/Bits';
import { MediaImage } from '../components/ui/MediaImage';
import { RailSkeleton } from '../components/ui/Skeletons';
import { useToast } from '../components/ui/Toast';
import { useAmbientStill } from '../components/Ambient';
import { useAsync, useDocumentTitle, useScrollY } from '../lib/hooks';
import {
  GENRE_FALLBACK,
  discoverMovies,
  getGenres,
  getMovieList,
  getTrending,
  imageSrcSet,
  imageUrl,
  type ImageSize,
} from '../lib/tmdb';
import { INDUSTRIES } from '../lib/industries';
import type { Genre, MovieSummary } from '../lib/tmdb-types';
import { formatYear } from '../lib/format';
import { useSettings, toggleSaved, useWatchlist, useRecentlyViewed } from '../lib/store';
import { navigate, searchHref } from '../lib/router';
import { haptic } from '../lib/native';

interface HomeData {
  trending: MovieSummary[];
  popular: MovieSummary[];
  topRated: MovieSummary[];
  nowPlaying: MovieSummary[];
  upcoming: MovieSummary[];
  telugu: MovieSummary[];
  indian: MovieSummary[];
  genres: Genre[];
  failed: boolean;
}

const EMPTY: HomeData = {
  trending: [],
  popular: [],
  topRated: [],
  nowPlaying: [],
  upcoming: [],
  telugu: [],
  indian: [],
  genres: [],
  failed: false,
};

function unwrap<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === 'fulfilled' ? result.value : fallback;
}

export function HomePage() {
  useDocumentTitle(null);
  const settings = useSettings();
  const watchlist = useWatchlist();
  const recentlyViewed = useRecentlyViewed();
  const { toast } = useToast();
  const scrollY = useScrollY();

  const { data, loading, error, retry } = useAsync<HomeData>(async () => {
    const [trending, popular, topRated, nowPlaying, upcoming, telugu, indian, genres] =
      await Promise.allSettled([
        getTrending('week'),
        getMovieList('popular'),
        getMovieList('top_rated'),
        getMovieList('now_playing'),
        getMovieList('upcoming'),
        discoverMovies({
          with_original_language: 'te',
          region: settings.region,
          sort_by: 'popularity.desc',
          'vote_count.gte': 5,
        }),
        discoverMovies({
          with_origin_country: 'IN',
          region: settings.region,
          sort_by: 'popularity.desc',
          'vote_count.gte': 5,
        }),
        getGenres(),
      ]);
    const empty = { page: 1, results: [], total_pages: 1, total_results: 0 };
    const settled = [trending, popular, topRated, nowPlaying, upcoming, telugu, indian];
    return {
      trending: unwrap(trending, empty).results,
      popular: unwrap(popular, empty).results,
      topRated: unwrap(topRated, empty).results,
      nowPlaying: unwrap(nowPlaying, empty).results,
      upcoming: unwrap(upcoming, empty).results,
      telugu: unwrap(telugu, empty).results,
      indian: unwrap(indian, empty).results,
      genres: unwrap(genres, { genres: [] }).genres,
      failed: settled.every((item) => item.status === 'rejected'),
    };
  }, [settings.region]);

  const home = data ?? EMPTY;

  const heroes = useMemo(() => {
    const pool = home.trending.filter((movie) => movie.backdrop_path);
    return (pool.length ? pool : home.popular.filter((movie) => movie.backdrop_path)).slice(0, 6);
  }, [home.trending, home.popular]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const hero = heroes[index % Math.max(1, heroes.length)];

  useAmbientStill(hero?.backdrop_path);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const heroContentY = useTransform(scrollYProgress, [0, 1], ['0%', '24%']);
  const heroFade = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  useEffect(() => {
    if (paused || heroes.length < 2 || settings.reduceMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((current) => (current + 1) % heroes.length);
    }, 8200);
    return () => window.clearInterval(timer);
  }, [heroes.length, paused, settings.reduceMotion]);

  useEffect(() => {
    if (index >= heroes.length) setIndex(0);
  }, [heroes.length, index]);

  const saved = hero ? watchlist.some((item) => item.id === hero.id) : false;

  const randomFilm = useCallback(() => {
    const pool = home.popular.length ? home.popular : home.trending;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    haptic('medium');
    navigate(`/movie/${pick.id}`);
  }, [home.popular, home.trending]);

  const onSaveHero = () => {
    if (!hero) return;
    const added = toggleSaved({
      id: hero.id,
      title: hero.title,
      poster_path: hero.poster_path,
      backdrop_path: hero.backdrop_path,
      release_date: hero.release_date,
      vote_average: hero.vote_average,
    });
    haptic('medium');
    toast(added ? `Saved “${hero.title}”` : `Removed “${hero.title}”`);
  };

  if (loading && !data) {
    return (
      <div className="home">
        <div className="hero hero--skeleton" />
        <div className="page">
          <div className="rail-head-skeleton" />
          <RailSkeleton count={6} />
          <div className="rail-head-skeleton" />
          <RailSkeleton count={6} />
        </div>
      </div>
    );
  }

  if (error || home.failed) {
    return (
      <div className="page" style={{ paddingTop: 120 }}>
        <div className="empty glass" style={{ borderRadius: 28 }}>
          <div className="empty__orb">
            <Info size={26} />
          </div>
          <h3>We lost the signal</h3>
          <p>MovieSearch couldn’t reach TMDB. Check your connection and try again.</p>
          <button type="button" className="btn btn--glass" onClick={retry} data-ripple style={{ marginTop: 12 }}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="home">
      <header className="topbar home-topbar" data-scrolled={scrollY > 24}>
        <div className="topbar__inner">
          <a className="brand" href="#/" aria-label="MovieSearch home">
            <span className="brand__mark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="7.2" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="12" cy="12" r="2.4" fill="currentColor" />
                <path d="M12 2.2v3M12 18.8v3M2.2 12h3M18.8 12h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <span className="brand__word">
              Movie<em>Search</em>
            </span>
            <span className="brand__tag">Every film, in focus</span>
          </a>
          <div className="topbar__actions">
            <button type="button" className="btn btn--icon" onClick={randomFilm} data-ripple aria-label="Surprise me with a film">
              <Dices size={18} />
            </button>
            <a className="btn btn--icon" href="#/search" data-ripple aria-label="Search films">
              <Search size={18} />
            </a>
          </div>
        </div>
      </header>

      <section className="hero" ref={heroRef}>
        <AnimatePresence mode="sync">
          {hero && (
            <motion.div
              key={hero.id}
              className="hero__media"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.div style={{ y: heroImageY, scale: heroScale }} className="hero__image-wrap">
                <MediaImage
                  className="hero__image"
                  src={imageUrl(hero.backdrop_path, 'w1280')}
                  srcSet={imageSrcSet(hero.backdrop_path, [
                    [780, 'w780' as ImageSize],
                    [1280, 'w1280' as ImageSize],
                    [1920, 'original' as ImageSize],
                  ])}
                  sizes="100vw"
                  alt=""
                  eager
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="hero__scrim" />
        <div className="hero__scrim hero__scrim--bottom" />

        <motion.div
          className="hero__content"
          style={{ y: heroContentY, opacity: heroFade }}
          drag={heroes.length > 1 ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.08}
          onDragEnd={(_event, info) => {
            if (Math.abs(info.offset.x) < 60) return;
            haptic('light');
            setIndex((current) =>
              info.offset.x < 0
                ? (current + 1) % heroes.length
                : (current - 1 + heroes.length) % heroes.length,
            );
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {hero ? (
            <>
              <span className="eyebrow">Trending this week</span>
              <h1 className="hero__title">{hero.title}</h1>
              <div className="hero__meta">
                <span className="hero__rating">
                  <Sparkles size={13} /> {hero.vote_average.toFixed(1)}
                </span>
                <span>{formatYear(hero.release_date)}</span>
                {hero.genre_ids?.slice(0, 2).map((id) => (
                  <span key={id} className="hero__genre">
                    {GENRE_FALLBACK[id] ?? ''}
                  </span>
                ))}
                {hero.vote_count > 0 && <span className="hero__votes">{hero.vote_count.toLocaleString()} votes</span>}
              </div>
              <p className="hero__overview">{hero.overview || 'No synopsis has been written for this film yet.'}</p>
              <div className="hero__actions">
                <a className="btn btn--primary" href={`#/movie/${hero.id}?trailer=1`} data-ripple data-bloom="true">
                  <Play size={16} fill="currentColor" strokeWidth={0} /> Watch trailer
                </a>
                <a className="btn btn--glass" href={`#/movie/${hero.id}`} data-ripple>
                  Details <ArrowRight size={15} />
                </a>
                <button
                  type="button"
                  className={`btn btn--icon ${saved ? 'btn--saved' : ''}`}
                  onClick={onSaveHero}
                  data-ripple
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
                >
                  {saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                </button>
              </div>
            </>
          ) : (
            <div className="hero__empty">
              <h1 className="hero__title">Find your next favourite film.</h1>
              <p className="hero__overview">Search a title, follow a cast and find where to watch.</p>
              <a className="btn btn--primary" href="#/search" data-ripple>
                <Search size={16} /> Start searching
              </a>
            </div>
          )}
        </motion.div>

        {heroes.length > 1 && (
          <div className="hero__dots" role="tablist" aria-label="Trending films">
            {heroes.map((movie, dotIndex) => (
              <button
                key={movie.id}
                type="button"
                className="hero__dot"
                data-active={dotIndex === index}
                onClick={() => {
                  haptic('light');
                  setIndex(dotIndex);
                }}
                aria-label={`Show ${movie.title}`}
                aria-selected={dotIndex === index}
                role="tab"
              />
            ))}
          </div>
        )}
      </section>

      <div className="page home__body">
        {home.popular.length > 0 && (
          <Section
            title="Popular right now"
            subtitle="What everyone is watching this week"
            action={{ label: 'See all', href: searchHref('', 'movies') }}
          >
            <div className="rail">
              <div className="rail__track">
                {home.popular.slice(0, 14).map((movie, cardIndex) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} eager={cardIndex < 4} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {home.telugu.length > 0 && (
          <Section
            title="Telugu cinema"
            subtitle="Tollywood’s most popular films in your region"
            action={{ label: 'See all', href: '/industry/telugu' }}
          >
            <div className="rail">
              <div className="rail__track">
                {home.telugu.slice(0, 14).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {home.indian.length > 0 && (
          <Section
            title="Indian cinema, all languages"
            subtitle="Telugu, Tamil, Hindi, Malayalam, Kannada and more — most popular in your region"
            action={{ label: 'See all', href: '/india' }}
          >
            <div className="rail">
              <div className="rail__track">
                {home.indian.slice(0, 14).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {home.topRated.length > 0 && (
          <Section
            title="The greats"
            subtitle="Top rated films of all time, according to TMDB members"
            action={{ label: 'See all', href: searchHref('', 'movies') }}
          >
            <div className="rail">
              <div className="rail__track">
                {home.topRated.slice(0, 14).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {recentlyViewed.length > 0 && (
          <Section title="Picking up where you left off" subtitle="Recently opened on this device">
            <div className="rail">
              <div className="rail__track">
                {recentlyViewed.slice(0, 10).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {home.nowPlaying.length > 0 && (
          <Section title="In cinemas" subtitle="Fresh on the big screen">
            <div className="rail">
              <div className="rail__track">
                {home.nowPlaying.slice(0, 14).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {home.upcoming.length > 0 && (
          <Section title="Coming soon" subtitle="Mark your calendar">
            <div className="rail">
              <div className="rail__track">
                {home.upcoming.slice(0, 14).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {watchlist.length > 0 && (
          <Section
            title="On your watchlist"
            subtitle="Ready when you are"
            action={{ label: 'Open list', href: '/watchlist' }}
          >
            <div className="rail">
              <div className="rail__track">
                {watchlist.slice(0, 10).map((movie) => (
                  <div className="rail__item" key={movie.id}>
                    <PosterCard movie={movie} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        <Section
          title="Indian cinema, by language"
          subtitle="Ten industries, one tap each"
          action={{ label: 'Open India', href: '/india' }}
        >
          <div className="rail industry-strip">
            <div className="rail__track">
              {INDUSTRIES.map((industry) => (
                <a
                  key={industry.slug}
                  className="industry-tile glass"
                  href={`#/industry/${industry.slug}`}
                  onClick={() => haptic('light')}
                  data-ripple
                >
                  <span className="industry-tile__native" lang="und">
                    {industry.native}
                  </span>
                  <span className="industry-tile__name">{industry.name}</span>
                </a>
              ))}
            </div>
          </div>
        </Section>

        {home.genres.length > 0 && (
          <Section title="Browse by mood" subtitle="Jump straight into a genre">
            <div className="genre-grid">
              {home.genres.map((genre) => (
                <a
                  key={genre.id}
                  className={`genre-tile genre-tile--${genre.id}`}
                  href={`#${searchHref('', 'movies', String(genre.id))}`}
                  data-ripple
                >
                  <span>{genre.name}</span>
                  <ArrowRight size={14} />
                </a>
              ))}
            </div>
          </Section>
        )}

        <div className="attribution">
          <span>Film data and artwork from</span>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
            TMDB
          </a>
          <span>· Streaming data by JustWatch</span>
          <span>· Crafted for people who love films.</span>
        </div>
      </div>
    </div>
  );
}
