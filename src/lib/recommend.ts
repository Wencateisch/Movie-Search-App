import { getPersonCredits } from './tmdb';
import type { PersonCredit } from './tmdb-types';

export interface PersonRef {
  id: number;
  name: string;
  profile_path: string | null;
  role: string;
}

export interface SharedCredit {
  movie: PersonCredit;
  people: PersonRef[];
  castCount: number;
  crewCount: number;
  score: number;
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
  signal?: AbortSignal,
): Promise<Array<R | undefined>> {
  const results: Array<R | undefined> = new Array(items.length);
  let cursor = 0;

  async function run() {
    while (cursor < items.length) {
      if (signal?.aborted) return;
      const index = cursor;
      cursor += 1;
      try {
        results[index] = await worker(items[index]);
      } catch {
        if (signal?.aborted) return;
        results[index] = undefined;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

interface Filmography {
  person: PersonRef;
  castIds: Set<number>;
  crewIds: Set<number>;
  /** best credit object per movie id */
  movies: Map<number, PersonCredit>;
}

/**
 * "More with this cast & crew": intersect the filmographies of the key people
 * in a film, then rank every other title by how many of them it shares.
 */
export async function findSharedCredits(
  movieId: number,
  people: PersonRef[],
  signal?: AbortSignal,
): Promise<SharedCredit[]> {
  const unique = new Map<number, PersonRef>();
  people.forEach((person) => {
    if (person.id && !unique.has(person.id)) unique.set(person.id, person);
  });
  const list = [...unique.values()].slice(0, 9);
  if (list.length === 0) return [];

  const filmographies = await mapPool(
    list,
    4,
    async (person) => {
      const credits = await getPersonCredits(person.id, signal);
      const castIds = new Set(credits.cast.map((credit) => credit.id));
      const crewIds = new Set(credits.crew.map((credit) => credit.id));
      const movies = new Map<number, PersonCredit>();
      [...credits.cast, ...credits.crew].forEach((credit) => {
        if (credit.media_type !== 'movie' || credit.id === movieId || credit.adult) return;
        const existing = movies.get(credit.id);
        // Prefer a credit that has artwork, then the higher rated one.
        if (
          !existing ||
          (!existing.poster_path && credit.poster_path) ||
          (!!credit.poster_path === !!existing.poster_path && credit.vote_count > existing.vote_count)
        ) {
          movies.set(credit.id, credit);
        }
      });
      return { person, castIds, crewIds, movies } satisfies Filmography;
    },
    signal,
  );

  const byMovie = new Map<
    number,
    {
      movie: PersonCredit;
      people: PersonRef[];
      cast: Set<number>;
      crew: Set<number>;
    }
  >();

  for (const filmography of filmographies) {
    if (!filmography) continue;
    for (const [id, movie] of filmography.movies) {
      let record = byMovie.get(id);
      if (!record) {
        record = { movie, people: [], cast: new Set(), crew: new Set() };
        byMovie.set(id, record);
      }
      record.people.push(filmography.person);
      if (filmography.castIds.has(id)) record.cast.add(filmography.person.id);
      else if (filmography.crewIds.has(id)) record.crew.add(filmography.person.id);
    }
  }

  const output: SharedCredit[] = [];
  byMovie.forEach((record) => {
    const castCount = record.cast.size;
    const crewCount = record.crew.size;
    output.push({
      movie: record.movie,
      people: record.people,
      castCount,
      crewCount,
      score: castCount * 3 + crewCount * 2,
    });
  });

  return output
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(Boolean(b.movie.poster_path)) - Number(Boolean(a.movie.poster_path)) ||
        b.movie.popularity - a.movie.popularity,
    )
    .slice(0, 18);
}

export function personRoleLabel(person: {
  job?: string;
  character?: string;
  department?: string;
}): string {
  return person.job || person.character || person.department || 'Cast';
}
