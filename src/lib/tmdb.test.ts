import { describe, expect, it } from 'vitest';
import {
  certificationFor,
  imageSrcSet,
  imageUrl,
  regionalRelease,
  youtubeThumb,
} from './tmdb';
import type { MovieDetail } from './tmdb-types';

function detailWith(overrides: Partial<MovieDetail>): MovieDetail {
  return {
    id: 550,
    title: 'Fight Club',
    release_date: '1999-10-15',
    ...overrides,
  } as MovieDetail;
}

describe('imageUrl', () => {
  it('builds a TMDB image URL for a size', () => {
    expect(imageUrl('/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg', 'w342')).toBe(
      'https://image.tmdb.org/t/p/w342/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg',
    );
  });

  it('returns an empty string when there is no artwork', () => {
    expect(imageUrl(null)).toBe('');
    expect(imageUrl(undefined)).toBe('');
  });

  it('passes absolute URLs through untouched', () => {
    expect(imageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  });
});

describe('imageSrcSet', () => {
  it('lists each size with its width descriptor', () => {
    expect(
      imageSrcSet('/p.jpg', [
        [342, 'w342'],
        [780, 'w780'],
      ]),
    ).toBe(
      'https://image.tmdb.org/t/p/w342/p.jpg 342w, https://image.tmdb.org/t/p/w780/p.jpg 780w',
    );
  });

  it('returns undefined when there is no artwork', () => {
    expect(imageSrcSet(null, [[342, 'w342']])).toBeUndefined();
  });
});

describe('youtubeThumb', () => {
  it('points at the stable thumbnail host', () => {
    expect(youtubeThumb('BdJKm16Co6M')).toBe(
      'https://i.ytimg.com/vi/BdJKm16Co6M/hqdefault.jpg',
    );
  });
});

describe('certificationFor', () => {
  const detail = detailWith({
    release_dates: {
      results: [
        {
          iso_3166_1: 'US',
          release_dates: [
            { certification: '', type: 3, release_date: '1999-10-15T00:00:00.000Z' },
          ],
        },
        {
          iso_3166_1: 'GB',
          release_dates: [
            { certification: '18', type: 3, release_date: '1999-11-12T00:00:00.000Z' },
          ],
        },
      ],
    },
  } as unknown as Partial<MovieDetail>);

  it('prefers the requested region', () => {
    expect(certificationFor(detail, 'GB')).toBe('18');
  });

  it('falls back to the US, then to nothing', () => {
    expect(certificationFor(detail, 'IN')).toBeNull();
    expect(certificationFor(detailWith({}), 'US')).toBeNull();
  });
});

describe('regionalRelease', () => {
  const detail = detailWith({
    release_dates: {
      results: [
        {
          iso_3166_1: 'GB',
          release_dates: [
            { certification: '', type: 6, release_date: '1999-09-10T00:00:00.000Z' },
            { certification: '', type: 3, release_date: '1999-11-12T00:00:00.000Z' },
          ],
        },
      ],
    },
  } as unknown as Partial<MovieDetail>);

  it('uses the theatrical date for the region', () => {
    expect(regionalRelease(detail, 'GB')).toBe('1999-11-12T00:00:00.000Z');
  });

  it('falls back to the film release date', () => {
    expect(regionalRelease(detail, 'IN')).toBe('1999-10-15');
    expect(regionalRelease(detailWith({ release_date: undefined }), 'IN')).toBeNull();
  });
});
