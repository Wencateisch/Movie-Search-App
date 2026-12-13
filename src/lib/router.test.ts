import { describe, expect, it } from 'vitest';
import { parseHash } from './router';

describe('parseHash', () => {
  it('treats an empty hash as home', () => {
    expect(parseHash('').route).toEqual({ name: 'home' });
    expect(parseHash('#').route).toEqual({ name: 'home' });
    expect(parseHash('#/').route).toEqual({ name: 'home' });
  });

  it('parses a film id', () => {
    expect(parseHash('#/movie/550').route).toEqual({ name: 'movie', id: 550 });
  });

  it('parses person and collection ids', () => {
    expect(parseHash('#/person/287').route).toEqual({ name: 'person', id: 287 });
    expect(parseHash('#/collection/10').route).toEqual({ name: 'collection', id: 10 });
  });

  it('decodes the search query and optional filters', () => {
    expect(parseHash('#/search?q=spider%20man&type=movies&genre=28').route).toEqual({
      name: 'search',
      query: 'spider man',
      filter: 'movies',
      genre: '28',
    });
  });

  it('reads an original-language filter', () => {
    expect(parseHash('#/search?type=movies&lang=te').route).toEqual({
      name: 'search',
      query: '',
      filter: 'movies',
      genre: undefined,
      language: 'te',
    });
  });

  it('keeps a bare search page usable', () => {
    expect(parseHash('#/search').route).toEqual({
      name: 'search',
      query: '',
      filter: undefined,
      genre: undefined,
      language: undefined,
    });
  });

  it('opens an industry page', () => {
    expect(parseHash('#/industry/telugu').route).toEqual({ name: 'industry', slug: 'telugu' });
    expect(parseHash('#/industry').route).toEqual({ name: 'industry', slug: 'indian' });
  });

  it('treats /india as the all-India hub', () => {
    expect(parseHash('#/india').route).toEqual({ name: 'industry', slug: 'indian' });
  });

  it('falls back to home for ids that are not positive integers', () => {
    expect(parseHash('#/movie/abc').route).toEqual({ name: 'home' });
    expect(parseHash('#/movie/0').route).toEqual({ name: 'home' });
    expect(parseHash('#/movie/-4').route).toEqual({ name: 'home' });
    expect(parseHash('#/movie').route).toEqual({ name: 'home' });
  });

  it('ignores unknown routes', () => {
    expect(parseHash('#/nope/123').route).toEqual({ name: 'home' });
  });

  it('round-trips the route key used for scroll restoration', () => {
    expect(parseHash('#/movie/550?x=1').key).toBe('/movie/550?x=1');
  });
});
