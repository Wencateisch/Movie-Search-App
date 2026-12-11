import { Sparkles, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { findSharedCredits, type PersonRef } from '../../lib/recommend';
import { useAsync } from '../../lib/hooks';
import { formatYear } from '../../lib/format';
import { imageSrcSet, imageUrl, type ImageSize } from '../../lib/tmdb';
import { MediaImage } from '../ui/MediaImage';

export function SharedCreditsSection({
  movieId,
  title,
  people,
}: {
  movieId: number;
  title: string;
  people: PersonRef[];
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const key = people.map((person) => person.id).join(',');

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '480px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const { data, loading } = useAsync(
    (signal) => findSharedCredits(movieId, people, signal),
    [movieId, key, visible],
    { enabled: visible && people.length > 0 },
  );

  if (!people.length) return null;
  if (!loading && data && data.length === 0) return null;

  return (
    <section className="detail-section" id="collaborations" ref={ref}>
      <div className="section-head">
        <div>
          <h2 className="section-title">
            <span className="section-title__icon">
              <Users size={15} />
            </span>
            More with this cast &amp; crew
          </h2>
          <p className="section-sub">
            Other films that share people with {title}, ranked by how many they have in common.
          </p>
        </div>
      </div>

      {loading || !data ? (
        <div className="rail">
          <div className="rail__track">
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="rail__item rail__item--shared" key={index}>
                <div className="shared-card shared-card--skeleton">
                  <span className="skeleton shared-card__poster" />
                  <span className="shared-card__info">
                    <span className="skeleton" style={{ height: 12, width: '80%' }} />
                    <span className="skeleton" style={{ height: 9, width: '50%', marginTop: 8 }} />
                    <span className="skeleton" style={{ height: 9, width: '64%', marginTop: 8 }} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rail">
          <div className="rail__track">
            {data.map((entry) => {
              const year = formatYear(entry.movie.release_date);
              const total = entry.castCount + entry.crewCount;
              return (
                <div className="rail__item rail__item--shared" key={entry.movie.id}>
                  <a
                    className="shared-card"
                    href={`#/movie/${entry.movie.id}`}
                    data-ripple
                    aria-label={`${entry.movie.title ?? entry.movie.name}, ${total} shared credits`}
                  >
                    <span className="shared-card__poster">
                      <MediaImage
                        src={imageUrl(entry.movie.poster_path, 'w185')}
                        srcSet={imageSrcSet(entry.movie.poster_path, [
                          [185, 'w185' as ImageSize],
                          [342, 'w342' as ImageSize],
                        ])}
                        alt={entry.movie.title ?? entry.movie.name ?? ''}
                      />
                    </span>
                    <span className="shared-card__info">
                      <strong>{entry.movie.title ?? entry.movie.name}</strong>
                      <small className="shared-card__meta">
                        {year !== '—' ? year : '—'}
                        {entry.movie.vote_average > 0 && <span>★ {entry.movie.vote_average.toFixed(1)}</span>}
                      </small>
                      <span className="shared-card__badges">
                        {entry.castCount > 0 && (
                          <span className="badge badge--accent">{entry.castCount} cast</span>
                        )}
                        {entry.crewCount > 0 && <span className="badge">{entry.crewCount} crew</span>}
                      </span>
                      <span className="shared-card__people">
                        <span className="cast-stack">
                          {entry.people.slice(0, 3).map((person) => (
                            <span className="cast-stack__item" key={person.id} title={person.name}>
                              <MediaImage
                                src={imageUrl(person.profile_path, 'w185')}
                                alt={person.name}
                                fallbackLabel={person.name.slice(0, 1)}
                              />
                            </span>
                          ))}
                        </span>
                        <span className="shared-card__names">
                          {entry.people
                            .slice(0, 2)
                            .map((person) => person.name.split(' ')[0])
                            .join(', ')}
                          {entry.people.length > 2 ? ` +${entry.people.length - 2}` : ''}
                        </span>
                      </span>
                    </span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="shared-note">
        <Sparkles size={13} /> Built by intersecting the filmographies of the lead cast and key crew.
      </p>
    </section>
  );
}
