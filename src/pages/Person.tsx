import {
  ArrowLeft,
  BookOpen,
  Cake,
  ExternalLink,
  Film,
  MapPin,
  Share2,
  Star,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { useAmbientStill } from '../components/Ambient';
import { MediaImage } from '../components/ui/MediaImage';
import { Segmented } from '../components/ui/Segmented';
import { EmptyState } from '../components/ui/Skeletons';
import { useAsync, useDocumentTitle, useScrollY } from '../lib/hooks';
import { ageLabel, cx, formatDate, formatYear, formatLongDate } from '../lib/format';
import { errorMessage, getPerson, imageSrcSet, imageUrl, type ImageSize } from '../lib/tmdb';
import type { PersonCredit } from '../lib/tmdb-types';
import { navigateBack } from '../lib/router';
import { openLink, shareContent } from '../lib/native';
import { useToast } from '../components/ui/Toast';

function dedupeMovies(credits: PersonCredit[]): PersonCredit[] {
  const map = new Map<number, PersonCredit>();
  credits.forEach((credit) => {
    if (credit.media_type !== 'movie' || credit.adult) return;
    const existing = map.get(credit.id);
    if (!existing) {
      map.set(credit.id, credit);
      return;
    }
    if (!existing.poster_path && credit.poster_path) map.set(credit.id, credit);
  });
  return [...map.values()];
}

function cleanAvatar(path: string | null | undefined) {
  return imageUrl(path, 'w500');
}

export function PersonPage({ id }: { id: number }) {
  const { data: person, loading, error, retry } = useAsync((signal) => getPerson(id, signal), [id]);
  const [tab, setTab] = useState<'acting' | 'crew'>('acting');
  const [bioOpen, setBioOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { toast } = useToast();
  const scrollY = useScrollY();

  useDocumentTitle(person?.name);

  const knownFor = useMemo(() => {
    const credits = dedupeMovies(person?.combined_credits?.cast ?? []);
    return credits
      .filter((credit) => credit.poster_path)
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 12);
  }, [person]);

  const acting = useMemo(
    () =>
      dedupeMovies(person?.combined_credits?.cast ?? []).sort(
        (a, b) =>
          (b.release_date ?? '').localeCompare(a.release_date ?? '') || b.popularity - a.popularity,
      ),
    [person],
  );

  const crewCredits = useMemo(() => {
    const map = new Map<number, { credit: PersonCredit; jobs: string[] }>();
    (person?.combined_credits?.crew ?? []).forEach((credit) => {
      if (credit.media_type !== 'movie' || credit.adult) return;
      const existing = map.get(credit.id);
      if (existing) {
        if (credit.job && !existing.jobs.includes(credit.job)) existing.jobs.push(credit.job);
      } else {
        map.set(credit.id, { credit, jobs: credit.job ? [credit.job] : ['Crew'] });
      }
    });
    return [...map.values()].sort((a, b) =>
      (b.credit.release_date ?? '').localeCompare(a.credit.release_date ?? ''),
    );
  }, [person]);

  const topStill = knownFor[0]?.backdrop_path ?? knownFor[0]?.poster_path;
  useAmbientStill(topStill);

  if (loading && !person) {
    return (
      <div className="page person-page">
        <div className="person-skeleton-page">
          <div className="skeleton" style={{ width: 190, height: 190, borderRadius: 999 }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ height: 42, width: '55%' }} />
            <div className="skeleton" style={{ height: 14, width: '35%', marginTop: 16 }} />
            <div className="skeleton" style={{ height: 80, width: '100%', marginTop: 24 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="page" style={{ paddingTop: 110 }}>
        <EmptyState
          title="We couldn’t find that person"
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

  const imdbId = person.external_ids?.imdb_id;
  const age = ageLabel(person.birthday, person.deathday);
  const bioLong = person.biography.length > 620;
  const visibleActing = showAll ? acting : acting.slice(0, 24);
  const visibleCrew = showAll ? crewCredits : crewCredits.slice(0, 24);

  const onShare = async () => {
    const shared = await shareContent({
      title: person.name,
      text: `${person.name} — on MovieSearch`,
      url: imdbId ? `https://www.imdb.com/name/${imdbId}/` : `https://www.themoviedb.org/person/${person.id}`,
      dialogTitle: 'Share',
    });
    if (shared) toast('Link ready to share');
  };

  return (
    <div className="person-page">
      <button
        type="button"
        className="detail-back"
        data-hide={scrollY > 440}
        onClick={() => navigateBack()}
        aria-label="Back"
        data-ripple
      >
        <ArrowLeft size={18} />
      </button>

      <div className="detail-mini" data-show={scrollY > 520}>
        <button type="button" className="btn btn--icon btn--sm" onClick={() => navigateBack()} aria-label="Back" data-ripple>
          <ArrowLeft size={17} />
        </button>
        <span className="detail-mini__title">{person.name}</span>
        <button
          type="button"
          className="btn btn--icon btn--sm"
          onClick={() => void onShare()}
          aria-label="Share"
          data-ripple
        >
          <Share2 size={16} />
        </button>
      </div>

      <header className="page person-hero">
        <div className="person-hero__photo">
          <MediaImage
            src={cleanAvatar(person.profile_path)}
            srcSet={imageSrcSet(person.profile_path, [
              [300, 'w300' as ImageSize],
              [500, 'w500' as ImageSize],
            ])}
            sizes="(max-width: 700px) 38vw, 220px"
            alt={person.name}
            fallbackLabel={person.name.slice(0, 2)}
            eager
          />
        </div>
        <div className="person-hero__intro">
          <span className="eyebrow">{person.known_for_department || 'Film'} · Person</span>
          <h1>{person.name}</h1>
          <div className="person-hero__meta">
            {person.birthday && (
              <span>
                <Cake size={13} /> {formatLongDate(person.birthday)}
                {age ? ` · ${age}` : ''}
              </span>
            )}
            {person.place_of_birth && (
              <span>
                <MapPin size={13} /> {person.place_of_birth}
              </span>
            )}
          </div>
          <div className="person-hero__actions">
            <button type="button" className="btn btn--glass btn--sm" onClick={onShare} data-ripple>
              <Share2 size={14} /> Share
            </button>
            {imdbId && (
              <a
                className="btn btn--glass btn--sm"
                href={`https://www.imdb.com/name/${imdbId}/`}
                onClick={(event) => {
                  event.preventDefault();
                  void openLink(`https://www.imdb.com/name/${imdbId}/`);
                }}
                data-ripple
              >
                IMDb <ExternalLink size={12} />
              </a>
            )}
            <a
              className="btn btn--glass btn--sm"
              href={`https://www.themoviedb.org/person/${person.id}`}
              onClick={(event) => {
                event.preventDefault();
                void openLink(`https://www.themoviedb.org/person/${person.id}`);
              }}
              data-ripple
            >
              TMDB <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </header>

      <div className="page person-body">
        <section className="detail-section">
          <div className="section-head">
            <div>
              <h2 className="section-title">Biography</h2>
              <p className="section-sub">From TMDB’s contributor-written biography</p>
            </div>
          </div>
          {person.biography ? (
            <div className="bio-card glass glass--soft">
              <p className={cx('bio-text', bioOpen && 'is-open')}>{person.biography}</p>
              {bioLong && (
                <button type="button" className="review-card__toggle" onClick={() => setBioOpen((v) => !v)}>
                  {bioOpen ? 'Show less' : 'Read full biography'}
                </button>
              )}
            </div>
          ) : (
            <p className="muted">No biography has been added for {person.name} yet.</p>
          )}

          <div className="person-facts">
            {person.known_for_department && (
              <div className="person-fact">
                <span className="person-fact__icon">
                  <Film size={15} />
                </span>
                <div>
                  <small>Known for</small>
                  <strong>{person.known_for_department}</strong>
                </div>
              </div>
            )}
            {person.birthday && (
              <div className="person-fact">
                <span className="person-fact__icon">
                  <UserRound size={15} />
                </span>
                <div>
                  <small>Born</small>
                  <strong>{formatDate(person.birthday)}</strong>
                </div>
              </div>
            )}
            {person.also_known_as?.length > 0 && (
              <div className="person-fact person-fact--wide">
                <span className="person-fact__icon">
                  <BookOpen size={15} />
                </span>
                <div>
                  <small>Also known as</small>
                  <strong>{person.also_known_as.slice(0, 4).join(' · ')}</strong>
                </div>
              </div>
            )}
          </div>
        </section>

        {knownFor.length > 0 && (
          <section className="detail-section">
            <div className="section-head">
              <div>
                <h2 className="section-title">Known for</h2>
                <p className="section-sub">The performances {person.name.split(' ')[0]} is best known for</p>
              </div>
            </div>
            <div className="rail">
              <div className="rail__track">
                {knownFor.map((credit) => (
                  <div className="rail__item" key={credit.id}>
                    <PosterCard
                      movie={{
                        id: credit.id,
                        title: credit.title ?? credit.name ?? '',
                        poster_path: credit.poster_path,
                        backdrop_path: credit.backdrop_path,
                        release_date: credit.release_date ?? credit.first_air_date ?? '',
                        vote_average: credit.vote_average,
                        genre_ids: credit.genre_ids,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="detail-section">
          <div className="section-head person-filmo-head">
            <div>
              <h2 className="section-title">Filmography</h2>
              <p className="section-sub">
                {acting.length} film{acting.length === 1 ? '' : 's'} as cast
                {crewCredits.length ? ` · ${crewCredits.length} in the crew` : ''}
              </p>
            </div>
            <Segmented
              items={[
                { value: 'acting', label: `Acting ${acting.length}` },
                { value: 'crew', label: `Crew ${crewCredits.length}` },
              ]}
              value={tab}
              onChange={(value) => setTab(value as 'acting' | 'crew')}
            />
          </div>

          {tab === 'acting' ? (
            visibleActing.length ? (
              <>
                <div className="credit-grid">
                  {visibleActing.map((credit) => (
                    <a className="credit-tile" key={credit.id} href={`#/movie/${credit.id}`} data-ripple>
                      <span className="credit-tile__poster">
                        <MediaImage
                          src={imageUrl(credit.poster_path, 'w185')}
                          alt={credit.title ?? ''}
                          fallbackLabel={formatYear(credit.release_date)}
                        />
                      </span>
                      <span className="credit-tile__text">
                        <strong>{credit.title ?? credit.name}</strong>
                        <small>
                          {formatYear(credit.release_date)}
                          {credit.character ? ` · ${credit.character}` : ''}
                        </small>
                        {credit.vote_average > 0 && (
                          <span className="credit-tile__rating">
                            <Star size={10} fill="currentColor" strokeWidth={0} />
                            {credit.vote_average.toFixed(1)}
                          </span>
                        )}
                      </span>
                    </a>
                  ))}
                </div>
                {acting.length > 24 && (
                  <div className="load-more">
                    <button type="button" className="btn btn--glass" onClick={() => setShowAll((v) => !v)} data-ripple>
                      {showAll ? 'Show fewer' : `Show all ${acting.length} films`}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="muted">No acting credits on TMDB.</p>
            )
          ) : visibleCrew.length ? (
            <>
              <div className="credit-grid">
                {visibleCrew.map(({ credit, jobs }) => (
                  <a className="credit-tile" key={credit.id} href={`#/movie/${credit.id}`} data-ripple>
                    <span className="credit-tile__poster">
                      <MediaImage
                        src={imageUrl(credit.poster_path, 'w185')}
                        alt={credit.title ?? ''}
                        fallbackLabel={formatYear(credit.release_date)}
                      />
                    </span>
                    <span className="credit-tile__text">
                      <strong>{credit.title ?? credit.name}</strong>
                      <small>
                        {formatYear(credit.release_date)}
                        {jobs.length ? ` · ${jobs.slice(0, 2).join(', ')}` : ''}
                      </small>
                      {credit.vote_average > 0 && (
                        <span className="credit-tile__rating">
                          <Star size={10} fill="currentColor" strokeWidth={0} />
                          {credit.vote_average.toFixed(1)}
                        </span>
                      )}
                    </span>
                  </a>
                ))}
              </div>
              {crewCredits.length > 24 && (
                <div className="load-more">
                  <button type="button" className="btn btn--glass" onClick={() => setShowAll((v) => !v)} data-ripple>
                    {showAll ? 'Show fewer' : `Show all ${crewCredits.length} credits`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="muted">No crew credits on TMDB.</p>
          )}
        </section>

        <div className="attribution">
          <span>Person data and photography from</span>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
            TMDB
          </a>
        </div>
      </div>
    </div>
  );
}
