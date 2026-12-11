import { ChevronRight, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CastMember, CrewMember } from '../../lib/tmdb-types';
import { imageUrl } from '../../lib/tmdb';
import { PersonCard } from '../PersonCard';
import { MediaImage } from '../ui/MediaImage';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';

export function CastRail({ cast, onViewAll }: { cast: CastMember[]; onViewAll: () => void }) {
  if (!cast.length) {
    return <p className="muted detail-empty-line">No cast information has been added for this film.</p>;
  }
  const visible = cast.slice(0, 16);
  return (
    <>
      <div className="rail">
        <div className="rail__track">
          {visible.map((person) => (
            <div className="rail__item rail__item--person" key={`${person.id}-${person.credit_id}`}>
              <PersonCard
                person={{
                  id: person.id,
                  name: person.name,
                  profile_path: person.profile_path,
                  character: person.character || 'Cast',
                }}
                size="sm"
              />
            </div>
          ))}
        </div>
      </div>
      {cast.length > visible.length && (
        <button type="button" className="btn btn--glass btn--sm view-all" onClick={onViewAll} data-ripple>
          <Users size={14} /> View all {cast.length} cast
        </button>
      )}
    </>
  );
}

const JOB_PRIORITY = [
  'Director',
  'Screenplay',
  'Writer',
  'Story',
  'Producer',
  'Executive Producer',
  'Director of Photography',
  'Original Music Composer',
  'Editor',
  'Production Design',
  'Costume Design',
  'Casting',
  'Visual Effects Supervisor',
  'Sound Designer',
  'Line Producer',
  'Novel',
  'Characters',
];

export function keyCrew(crew: CrewMember[], limit = 12): Array<{ person: CrewMember; jobs: string[] }> {
  const byPerson = new Map<number, { person: CrewMember; jobs: string[] }>();
  crew.forEach((member) => {
    const existing = byPerson.get(member.id);
    if (existing) {
      if (!existing.jobs.includes(member.job)) existing.jobs.push(member.job);
    } else {
      byPerson.set(member.id, { person: member, jobs: [member.job] });
    }
  });
  const list = [...byPerson.values()];
  list.sort((a, b) => {
    const aIndex = Math.min(...a.jobs.map((job) => (JOB_PRIORITY.includes(job) ? JOB_PRIORITY.indexOf(job) : 99)));
    const bIndex = Math.min(...b.jobs.map((job) => (JOB_PRIORITY.includes(job) ? JOB_PRIORITY.indexOf(job) : 99)));
    return aIndex - bIndex;
  });
  return list.slice(0, limit);
}

export function CrewList({
  crew,
  onViewAll,
}: {
  crew: CrewMember[];
  onViewAll: () => void;
}) {
  const people = useMemo(() => keyCrew(crew), [crew]);
  if (!people.length) {
    return <p className="muted detail-empty-line">No crew information has been added for this film.</p>;
  }
  return (
    <>
      <div className="crew-grid">
        {people.map(({ person, jobs }) => (
          <a
            className="crew-row"
            key={person.id}
            href={`#/person/${person.id}`}
            data-ripple
          >
            <span className="avatar crew-row__avatar">
              <MediaImage
                src={imageUrl(person.profile_path, 'w185')}
                alt={person.name}
                fallbackLabel={person.name.slice(0, 1)}
              />
            </span>
            <span className="crew-row__text">
              <strong>{person.name}</strong>
              <small>{jobs.slice(0, 2).join(' · ')}</small>
            </span>
            <ChevronRight size={15} className="crew-row__chevron" />
          </a>
        ))}
      </div>
      {crew.length > people.length && (
        <button type="button" className="btn btn--glass btn--sm view-all" onClick={onViewAll} data-ripple>
          <Users size={14} /> View all {new Set(crew.map((member) => member.id)).size} crew
        </button>
      )}
    </>
  );
}

export function FullCastSheet({
  open,
  onClose,
  cast,
  crew,
  title,
}: {
  open: boolean;
  onClose: () => void;
  cast: CastMember[];
  crew: CrewMember[];
  title: string;
}) {
  const [tab, setTab] = useState<'cast' | 'crew'>('cast');
  const [query, setQuery] = useState('');

  const castResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return cast;
    return cast.filter(
      (person) =>
        person.name.toLowerCase().includes(term) ||
        person.character?.toLowerCase().includes(term),
    );
  }, [cast, query]);

  const crewGroups = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = term
      ? crew.filter(
          (person) =>
            person.name.toLowerCase().includes(term) || person.job.toLowerCase().includes(term),
        )
      : crew;
    const byDepartment = new Map<string, CrewMember[]>();
    filtered.forEach((person) => {
      const department = person.department || 'Crew';
      if (!byDepartment.has(department)) byDepartment.set(department, []);
      byDepartment.get(department)!.push(person);
    });
    return [...byDepartment.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [crew, query]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={tab === 'cast' ? `Cast of ${title}` : `Crew of ${title}`}
      subtitle={tab === 'cast' ? `${cast.length} credited performers` : `${crew.length} credited crew members`}
    >
      <div className="cast-sheet__tools">
        <Segmented
          items={[
            { value: 'cast', label: `Cast ${cast.length}` },
            { value: 'crew', label: `Crew ${crew.length}` },
          ]}
          value={tab}
          onChange={(value) => setTab(value as 'cast' | 'crew')}
        />
        <label className="field cast-sheet__search">
          <Search size={15} className="field__icon" />
          <input
            type="search"
            placeholder={tab === 'cast' ? 'Find a performer' : 'Find a job or name'}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {tab === 'cast' ? (
        <div className="cast-list">
          {castResults.map((person) => (
            <a className="cast-row" key={person.credit_id} href={`#/person/${person.id}`} data-ripple>
              <span className="avatar cast-row__avatar">
                <MediaImage
                  src={imageUrl(person.profile_path, 'w185')}
                  alt={person.name}
                  fallbackLabel={person.name.slice(0, 1)}
                />
              </span>
              <span className="cast-row__text">
                <strong>{person.name}</strong>
                <small>{person.character || 'Cast'}</small>
              </span>
              <ChevronRight size={15} />
            </a>
          ))}
          {!castResults.length && <p className="picker-empty">No cast member matches “{query}”.</p>}
        </div>
      ) : (
        <div className="cast-list">
          {crewGroups.map(([department, members]) => (
            <div key={department} className="crew-group">
              <h4 className="crew-group__title">{department}</h4>
              {members.map((person) => (
                <a
                  className="cast-row"
                  key={`${person.credit_id}-${person.job}`}
                  href={`#/person/${person.id}`}
                  data-ripple
                >
                  <span className="avatar cast-row__avatar">
                    <MediaImage
                      src={imageUrl(person.profile_path, 'w185')}
                      alt={person.name}
                      fallbackLabel={person.name.slice(0, 1)}
                    />
                  </span>
                  <span className="cast-row__text">
                    <strong>{person.name}</strong>
                    <small>{person.job}</small>
                  </span>
                  <ChevronRight size={15} />
                </a>
              ))}
            </div>
          ))}
          {!crewGroups.length && <p className="picker-empty">No crew member matches “{query}”.</p>}
        </div>
      )}
    </Sheet>
  );
}
