import { imageSrcSet, imageUrl, type ImageSize } from '../lib/tmdb';
import type { CastMember, SearchPerson } from '../lib/tmdb-types';
import { cx } from '../lib/format';
import { MediaImage } from './ui/MediaImage';

interface PersonCardProps {
  person: Pick<SearchPerson, 'id' | 'name' | 'profile_path'> & {
    known_for_department?: string;
    character?: string;
  };
  className?: string;
  size?: 'sm' | 'md';
}

export function PersonCard({ person, className, size = 'md' }: PersonCardProps) {
  return (
    <a className={cx('person-card', `person-card--${size}`, className)} href={`#/person/${person.id}`} data-ripple>
      <div className="person-card__photo">
        <MediaImage
          src={imageUrl(person.profile_path, 'w185')}
          srcSet={imageSrcSet(person.profile_path, [
            [185, 'w185' as ImageSize],
            [300, 'w300' as ImageSize],
          ])}
          sizes={size === 'sm' ? '64px' : '150px'}
          alt={person.name}
          fallbackLabel={person.name.slice(0, 1)}
        />
      </div>
      <span className="person-card__name">{person.name}</span>
      {(person.character || person.known_for_department) && (
        <span className="person-card__role">
          {person.character || person.known_for_department}
        </span>
      )}
    </a>
  );
}

/** Compact overlapping cast strip used on cards ("4 shared cast"). */
export function CastStack({ people, max = 4 }: { people: CastMember[]; max?: number }) {
  return (
    <span className="cast-stack">
      {people.slice(0, max).map((person) => (
        <span className="cast-stack__item" key={person.id} title={person.name}>
          <MediaImage
            src={imageUrl(person.profile_path, 'w185')}
            alt={person.name}
            fallbackLabel={person.name.slice(0, 1)}
          />
        </span>
      ))}
    </span>
  );
}
