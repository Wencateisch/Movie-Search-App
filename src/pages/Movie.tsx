import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Clapperboard,
  Clock3,
  ExternalLink,
  Globe2,
  Images,
  Play,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CastRail, CrewList, FullCastSheet } from '../components/movie/CastCrew';
import { Gallery } from '../components/movie/Gallery';
import { Reviews } from '../components/movie/Reviews';
import { SharedCreditsSection } from '../components/movie/SharedCredits';
import { TrailerSheet } from '../components/movie/TrailerSheet';
import { WatchProviders } from '../components/movie/WatchProviders';
import { RegionSheet } from '../components/PickerSheets';
import { RatingRing } from '../components/ui/Bits';
import { MediaImage } from '../components/ui/MediaImage';
import { EmptyState } from '../components/ui/Skeletons';
import { useToast } from '../components/ui/Toast';
import { useAsync, useDocumentTitle, useScrollY } from '../lib/hooks';
import {
  compactNumber,
  formatDate,
  formatMoney,
  formatRuntime,
  formatYear,
  languageName,
} from '../lib/format';
import {
  bestTrailer,
  certificationFor,
  errorMessage,
  getMovie,
  getMovieProviders,
  imageSrcSet,
  imageUrl,
  isAbortError,
  pickVideos,
  regionalRelease,
  type ImageSize,
} from '../lib/tmdb';
import { useSettings, useWatchlist, toggleSaved, rememberView, settingsStore } from '../lib/store';
import { industryForLanguage } from '../lib/industries';
import { navigate, navigateBack } from '../lib/router';
import { haptic, openLink, shareContent } from '../lib/native';
import type { PersonRef } from '../lib/recommend';

const jumpLinks = [
  { id: 'watch', label: 'Where to watch' },
  { id: 'story', label: 'Story' },
  { id: 'cast', label: 'Cast' },
  { id: 'crew', label: 'Crew' },
  { id: 'collaborations', label: 'Collaborations' },
  { id: 'videos', label: 'Videos' },
  { id: 'similar', label: 'Similar' },
  { id: 'photos', label: 'Photos' },
  { id: 'reviews', label: 'Reviews' },
];

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  haptic('light');
}

export function MoviePage({ id }: { id: number }) {
  const settings = useSettings();
  const watchlist = useWatchlist();
  const { toast } = useToast();
  const scrollY = useScrollY();

  const { data: movie, loading, error, retry } = useAsync((signal) => getMovie(id, signal), [id]);
  const providers = useAsync(
    () => getMovieProviders(id, settings.region),
    [id, settings.region],
    { enabled: Boolean(movie), keepPrevious: true },
  );

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [trailerKey, setTrailerKey] = useState<string | undefined>();
  const [castOpen, setCastOpen] = useState(false);
  const [crewOpen, setCrewOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [clampable, setClampable] = useState(false);
  const synopsisRef = useRef<HTMLParagraphElement>(null);
  const autoTrailer = useRef(
    typeof window !== 'undefined' && window.location.hash.includes('trailer=1'),
  );

  useDocumentTitle(movie?.title);

  // Show “Read more” whenever the synopsis is actually cut off, regardless
  // of its character count (line length differs a lot on phones).
  useEffect(() => {
    if (expanded) return;
    const element = synopsisRef.current;
    if (!element) return;
    const measure = () => setClampable(element.scrollHeight > element.clientHeight + 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [movie?.overview, expanded]);

  const videos = useMemo(() => (movie ? pickVideos(movie) : []), [movie]);
  const trailer = movie ? bestTrailer(movie) : undefined;
  const cast = movie?.credits?.cast ?? [];
  const crew = movie?.credits?.crew ?? [];
  const certification = movie ? certificationFor(movie, settings.region) : null;
  const industry = movie ? industryForLanguage(movie.original_language) : null;
  const saved = watchlist.some((item) => item.id === id);

  const keyPeople = useMemo<PersonRef[]>(() => {
    if (!movie) return [];
    const people: PersonRef[] = cast.slice(0, 6).map((person) => ({
      id: person.id,
      name: person.name,
      profile_path: person.profile_path,
      role: person.character ? `Cast — ${person.character}` : 'Cast',
    }));
    const director = crew.find((person) => person.job === 'Director');
    if (director) {
      people.push({
        id: director.id,
        name: director.name,
        profile_path: director.profile_path,
        role: 'Director',
      });
    }
    crew
      .filter((person) => ['Screenplay', 'Writer', 'Story'].includes(person.job))
      .slice(0, 2)
      .forEach((person) => {
        if (people.some((entry) => entry.id === person.id)) return;
        people.push({
          id: person.id,
          name: person.name,
          profile_path: person.profile_path,
          role: 'Writer',
        });
      });
    return people;
  }, [movie, cast, crew]);

  const similar = useMemo(() => {
    if (!movie) return [];
    const seen = new Set<number>([movie.id]);
    return [...(movie.recommendations?.results ?? []), ...(movie.similar?.results ?? [])]
      .filter((entry) => {
        if (seen.has(entry.id) || !entry.poster_path) return false;
        seen.add(entry.id);
        return true;
      })
      .slice(0, 16);
  }, [movie]);

  useEffect(() => {
    if (!movie) return;
    rememberView({
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date,
      vote_average: movie.vote_average,
      runtime: movie.runtime,
    });
  }, [movie]);

  useEffect(() => {
    if (autoTrailer.current && videos.length > 0) {
      autoTrailer.current = false;
      setTrailerKey(videos[0].key);
      setTrailerOpen(true);
    }
  }, [videos]);

  const onSave = () => {
    if (!movie) return;
    const added = toggleSaved({
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date,
      vote_average: movie.vote_average,
      runtime: movie.runtime,
    });
    haptic(added ? 'medium' : 'light');
    toast(added ? `Saved “${movie.title}”` : `Removed “${movie.title}”`);
  };

  const onShare = async () => {
    if (!movie) return;
    const url = movie.imdb_id
      ? `https://www.imdb.com/title/${movie.imdb_id}/`
      : `https://www.themoviedb.org/movie/${movie.id}`;
    const year = formatYear(movie.release_date);
    const shared = await shareContent({
      title: movie.title,
      text: `${movie.title}${year !== '—' ? ` (${year})` : ''} — on MovieSearch`,
      url,
      dialogTitle: 'Share this film',
    });
    if (shared) toast('Link ready to share');
  };

  const openVideo = (key: string) => {
    setTrailerKey(key);
    setTrailerOpen(true);
    haptic('light');
  };

  if (loading && !movie) {
    return (
      <div className="detail-page">
        <div className="detail-hero detail-hero--skeleton">
          <div className="detail-hero__inner page">
            <div className="skeleton detail-poster--skeleton" />
            <div style={{ flex: 1, maxWidth: 560 }}>
              <div className="skeleton" style={{ height: 54, width: '70%' }} />
              <div className="skeleton" style={{ height: 14, width: '45%', marginTop: 16 }} />
              <div className="skeleton" style={{ height: 60, width: '100%', marginTop: 22 }} />
              <div className="skeleton" style={{ height: 46, width: 260, marginTop: 26 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    if (error && isAbortError(error)) return null;
    return (
      <div className="page" style={{ paddingTop: 110 }}>
        <EmptyState
          title="This film slipped away"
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

  const year = formatYear(movie.release_date);
  const logo = (movie.images?.logos ?? [])
    .filter((image) => !image.iso_639_1 || image.iso_639_1 === 'en')
    .sort((a, b) => b.vote_average - a.vote_average)[0];
  const release = regionalRelease(movie, settings.region);
  const imdbId = movie.imdb_id ?? movie.external_ids?.imdb_id ?? null;
  const tmdbUrl = `https://www.themoviedb.org/movie/${movie.id}`;
  const hasReviews = (movie.reviews?.results ?? []).length > 0;

  const facts: Array<{ label: string; value: ReactNode }> = [
    { label: 'Status', value: movie.status || '—' },
    { label: 'Release', value: formatDate(release, { day: 'numeric', month: 'long', year: 'numeric' }) },
    { label: 'Runtime', value: formatRuntime(movie.runtime) },
  ];
  if (certification) facts.push({ label: 'Certification', value: certification });
  if (movie.original_title && movie.original_title !== movie.title) {
    facts.push({ label: 'Original title', value: movie.original_title });
  }
  facts.push(
    { label: 'Original language', value: languageName(movie.original_language) },
    { label: 'Budget', value: formatMoney(movie.budget) },
    { label: 'Box office', value: formatMoney(movie.revenue) },
    {
      label: 'Countries',
      value: movie.production_countries.map((country) => country.name).join(', ') || '—',
    },
  );

  return (
    <div className="detail-page">
      <button
        type="button"
        className="detail-back"
        data-hide={scrollY > 440}
        onClick={() => navigateBack()}
        aria-label="Back"
        data-ripple
      >
        <ArrowLeft size={19} />
      </button>

      <div className="detail-mini" data-show={scrollY > 520}>
        <button type="button" className="btn btn--icon btn--sm" onClick={() => navigateBack()} aria-label="Back" data-ripple>
          <ArrowLeft size={17} />
        </button>
        <span className="detail-mini__title">{movie.title}</span>
        <button
          type="button"
          className={`btn btn--icon btn--sm ${saved ? 'btn--saved' : ''}`}
          onClick={onSave}
          aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
          data-ripple
        >
          {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
        </button>
      </div>

      <section className="detail-hero">
        <div className="detail-hero__bg">
          <MediaImage
            src={imageUrl(movie.backdrop_path, 'w1280')}
            srcSet={imageSrcSet(movie.backdrop_path, [
              [780, 'w780' as ImageSize],
              [1280, 'w1280' as ImageSize],
              [1920, 'original' as ImageSize],
            ])}
            sizes="100vw"
            alt=""
            eager
          />
        </div>
        <div className="detail-hero__scrim" />

        <div className="detail-hero__inner page">
          <motion.div
            className="detail-poster"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          >
            <MediaImage
              src={imageUrl(movie.poster_path, 'w500')}
              srcSet={imageSrcSet(movie.poster_path, [
                [342, 'w342' as ImageSize],
                [500, 'w500' as ImageSize],
                [780, 'w780' as ImageSize],
              ])}
              sizes="(max-width: 700px) 34vw, 260px"
              alt={`${movie.title} poster`}
              fallbackLabel={movie.title.slice(0, 2)}
              eager
            />
          </motion.div>

          <div className="detail-intro">
            <div className="detail-kicker">
              <span className="eyebrow">Film</span>
              {certification && <span className="cert-badge">{certification}</span>}
              {movie.status && movie.status !== 'Released' && <span className="badge">{movie.status}</span>}
            </div>

            {logo ? (
              <img
                className="detail-logo"
                src={imageUrl(logo.file_path, 'w500')}
                alt={movie.title}
              />
            ) : (
              <h1 className="detail-title">{movie.title}</h1>
            )}
            {logo && <span className="sr-only">{movie.title}</span>}

            {movie.tagline && <p className="detail-tagline">“{movie.tagline}”</p>}

            <div className="detail-meta">
              <span>{year !== '—' ? year : 'Unreleased'}</span>
              {movie.runtime ? (
                <>
                  <i className="poster-meta__dot" />
                  <span>{formatRuntime(movie.runtime)}</span>
                </>
              ) : null}
              {movie.genres.slice(0, 3).map((genre) => (
                <a
                  key={genre.id}
                  className="detail-genre"
                  href={`#/search?type=movies&genre=${genre.id}`}
                  data-ripple
                >
                  {genre.name}
                </a>
              ))}
              {industry && (
                <a className="detail-genre" href={`#/industry/${industry.slug}`} data-ripple>
                  <span aria-hidden="true">{industry.native}</span> {industry.name}
                </a>
              )}
            </div>

            <div className="detail-scorerow">
              <RatingRing value={movie.vote_average} size={58} />
              <div className="detail-scorerow__text">
                <strong>
                  {movie.vote_average.toFixed(1)} <span>/ 10</span>
                </strong>
                <small>
                  TMDB rating · {compactNumber(movie.vote_count)} vote{movie.vote_count === 1 ? '' : 's'}
                </small>
              </div>
            </div>

            <div className="detail-actions">
              {trailer ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openVideo(trailer.key)}
                  data-ripple
                  data-bloom="true"
                >
                  <Play size={16} fill="currentColor" strokeWidth={0} /> Watch trailer
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => scrollTo('watch')}
                  data-ripple
                >
                  <Play size={16} fill="currentColor" strokeWidth={0} /> Where to watch
                </button>
              )}
              <button
                type="button"
                className={`btn btn--glass ${saved ? 'btn--saved' : ''}`}
                onClick={onSave}
                data-ripple
                aria-pressed={saved}
              >
                {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                {saved ? 'Saved' : 'Watchlist'}
              </button>
              <button type="button" className="btn btn--icon" onClick={onShare} aria-label="Share" data-ripple>
                <Share2 size={17} />
              </button>
              {imdbId && (
                <a
                  className="btn btn--icon"
                  href={`https://www.imdb.com/title/${imdbId}/`}
                  onClick={(event) => {
                    event.preventDefault();
                    void openLink(`https://www.imdb.com/title/${imdbId}/`);
                  }}
                  aria-label="Open on IMDb"
                  data-ripple
                >
                  <span className="imdb-mark">IMDb</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="page detail-body">
        <nav className="detail-jump" aria-label="Jump to section">
          {jumpLinks
            .filter((link) => {
              if (link.id === 'collaborations') return keyPeople.length > 0;
              if (link.id === 'videos') return videos.length > 0;
              if (link.id === 'reviews') return hasReviews;
              if (link.id === 'photos') return (movie.images?.backdrops?.length ?? 0) > 1;
              if (link.id === 'similar') return similar.length > 0;
              return true;
            })
            .map((link) => (
              <button key={link.id} type="button" className="chip chip--sm" onClick={() => scrollTo(link.id)} data-ripple>
                {link.label}
              </button>
            ))}
        </nav>

        <WatchProviders
          data={providers.data}
          region={settings.region}
          loading={providers.loading}
          failed={Boolean(providers.error)}
          onPickRegion={() => setRegionOpen(true)}
          onSelectRegion={(iso) => {
            settingsStore.set({ region: iso });
            haptic('light');
          }}
          title={movie.title}
        />

        <section className="detail-section" id="story">
          <div className="story-grid">
            <div className="story-main">
              <h2 className="section-title">The story</h2>
              <p ref={synopsisRef} className={`synopsis ${expanded ? 'is-open' : ''}`}>
                {movie.overview || 'No synopsis has been written for this film yet.'}
              </p>
              {clampable && (
                <button
                  type="button"
                  className="review-card__toggle"
                  onClick={() => setExpanded((current) => !current)}
                >
                  {expanded ? 'Show less' : 'Read more'}
                </button>
              )}
              {movie.tagline && !expanded && <p className="story-tagline">“{movie.tagline}”</p>}

              {(movie.keywords?.keywords.length ?? 0) > 0 && (
                <div className="story-keywords">
                  <h4>Keywords</h4>
                  <div className="chips chips--wrap">
                    {movie.keywords!.keywords.slice(0, 10).map((keyword) => (
                      <a
                        key={keyword.id}
                        className="chip chip--sm"
                        href={`#/search?q=${encodeURIComponent(keyword.name)}`}
                        data-ripple
                      >
                        {keyword.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="facts glass glass--soft">
              <h3>Details</h3>
              <dl>
                {facts.map((fact) => (
                  <div className="facts__row" key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
                {movie.production_companies.length > 0 && (
                  <div className="facts__row facts__row--stack">
                    <dt>Production</dt>
                    <dd>
                      {movie.production_companies.slice(0, 4).map((company) => company.name).join(' · ')}
                    </dd>
                  </div>
                )}
                {movie.spoken_languages.length > 1 && (
                  <div className="facts__row facts__row--stack">
                    <dt>Spoken languages</dt>
                    <dd>{movie.spoken_languages.map((language) => language.english_name).join(', ')}</dd>
                  </div>
                )}
              </dl>
              <div className="facts__links">
                {imdbId && (
                  <a
                    href={`https://www.imdb.com/title/${imdbId}/`}
                    onClick={(event) => {
                      event.preventDefault();
                      void openLink(`https://www.imdb.com/title/${imdbId}/`);
                    }}
                  >
                    IMDb <ExternalLink size={11} />
                  </a>
                )}
                <a
                  href={tmdbUrl}
                  onClick={(event) => {
                    event.preventDefault();
                    void openLink(tmdbUrl);
                  }}
                >
                  TMDB <ExternalLink size={11} />
                </a>
                {movie.homepage && (
                  <a
                    href={movie.homepage}
                    onClick={(event) => {
                      event.preventDefault();
                      void openLink(movie.homepage!);
                    }}
                  >
                    Official site <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </aside>
          </div>
        </section>

        <section className="detail-section" id="cast">
          <div className="section-head">
            <div>
              <h2 className="section-title">Cast</h2>
              <p className="section-sub">
                {cast.length ? `Top ${Math.min(cast.length, 16)} of ${cast.length} credited performers` : 'No cast yet'}
              </p>
            </div>
            {cast.length > 0 && (
              <button type="button" className="section-head__link" onClick={() => setCastOpen(true)}>
                All {cast.length} <Users size={13} />
              </button>
            )}
          </div>
          <CastRail cast={cast} onViewAll={() => setCastOpen(true)} />
        </section>

        <section className="detail-section" id="crew">
          <div className="section-head">
            <div>
              <h2 className="section-title">Crew</h2>
              <p className="section-sub">The people who made it happen</p>
            </div>
          </div>
          <CrewList crew={crew} onViewAll={() => setCrewOpen(true)} />
        </section>

        <SharedCreditsSection movieId={movie.id} title={movie.title} people={keyPeople} />

        {videos.length > 0 && (
          <section className="detail-section" id="videos">
            <div className="section-head">
              <div>
                <h2 className="section-title">Videos</h2>
                <p className="section-sub">Trailers, teasers and featurettes</p>
              </div>
            </div>
            <div className="video-grid">
              {videos.slice(0, 6).map((video) => (
                <button
                  type="button"
                  className="video-card"
                  key={video.id}
                  onClick={() => openVideo(video.key)}
                  data-ripple
                >
                  <span className="video-card__thumb">
                    <img src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`} alt="" loading="lazy" />
                    <span className="video-card__play">
                      <Play size={16} fill="currentColor" strokeWidth={0} />
                    </span>
                  </span>
                  <span className="video-card__title">{video.name}</span>
                  <span className="video-card__meta">
                    {video.type} · {formatYear(video.published_at)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {similar.length > 0 && (
          <section className="detail-section" id="similar">
            <div className="section-head">
              <div>
                <h2 className="section-title">If you liked this</h2>
                <p className="section-sub">Recommended by TMDB members with similar taste</p>
              </div>
            </div>
            <div className="rail">
              <div className="rail__track">
                {similar.slice(0, 14).map((entry) => (
                  <div className="rail__item" key={entry.id}>
                    <a className="similar-tile" href={`#/movie/${entry.id}`} data-ripple>
                      <span className="similar-tile__poster">
                        <MediaImage
                          src={imageUrl(entry.poster_path, 'w342')}
                          alt={entry.title}
                        />
                      </span>
                      <span className="similar-tile__title">{entry.title}</span>
                      <span className="similar-tile__meta">
                        {formatYear(entry.release_date)} · ★ {entry.vote_average.toFixed(1)}
                      </span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {(movie.images?.backdrops?.length ?? 0) > 1 && (
          <section className="detail-section" id="photos">
            <div className="section-head">
              <div>
                <h2 className="section-title">
                  <span className="section-title__icon">
                    <Images size={15} />
                  </span>
                  Photos
                </h2>
                <p className="section-sub">Stills and artwork from the film</p>
              </div>
            </div>
            <Gallery backdrops={movie.images?.backdrops ?? []} posters={movie.images?.posters ?? []} title={movie.title} />
          </section>
        )}

        <Reviews reviews={movie.reviews?.results ?? []} movieTitle={movie.title} />

        {movie.belongs_to_collection && (
          <section className="detail-section">
            <a
              className="collection-banner glass"
              href={`#/collection/${movie.belongs_to_collection.id}`}
              data-ripple
            >
              <span className="collection-banner__art">
                <MediaImage
                  src={imageUrl(movie.belongs_to_collection.backdrop_path ?? movie.belongs_to_collection.poster_path, 'w780')}
                  alt=""
                />
              </span>
              <span className="collection-banner__text">
                <small>
                  <Clapperboard size={12} /> Part of the collection
                </small>
                <strong>{movie.belongs_to_collection.name}</strong>
                <span>See every film in order</span>
              </span>
              <span className="collection-banner__arrow">→</span>
            </a>
          </section>
        )}

        <div className="detail-facts-strip">
          <span>
            <CalendarDays size={13} /> Released {formatDate(release)}
          </span>
          <span>
            <Clock3 size={13} /> {formatRuntime(movie.runtime)}
          </span>
          <span>
            <Star size={13} /> {movie.vote_average.toFixed(1)} from {compactNumber(movie.vote_count)} votes
          </span>
          <span>
            <Globe2 size={13} /> {languageName(movie.original_language)}
          </span>
        </div>

        <div className="attribution">
          <span>Film data and artwork from</span>
          <a href="https://www.themoviedb.org/movie" target="_blank" rel="noreferrer">
            TMDB
          </a>
          <span>· Streaming availability by JustWatch</span>
          <button type="button" className="attribution__button" onClick={() => navigate('/settings')}>
            Data settings
          </button>
        </div>
      </div>

      <TrailerSheet
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        videos={videos}
        title={movie.title}
        startKey={trailerKey}
      />
      <FullCastSheet
        open={castOpen}
        onClose={() => setCastOpen(false)}
        cast={cast}
        crew={crew}
        title={movie.title}
      />
      <FullCastSheet
        open={crewOpen}
        onClose={() => setCrewOpen(false)}
        cast={cast}
        crew={crew}
        title={movie.title}
      />
      <RegionSheet open={regionOpen} onClose={() => setRegionOpen(false)} />
    </div>
  );
}
