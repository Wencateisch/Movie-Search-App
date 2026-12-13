import { describe, expect, it } from 'vitest';
import {
  compactNumber,
  cx,
  flagEmoji,
  formatMoney,
  formatRuntime,
  hueFromId,
  initials,
  isRecent,
  pluralize,
  scoreTone,
  truncate,
} from './format';

describe('formatRuntime', () => {
  it('formats hours and minutes', () => {
    expect(formatRuntime(139)).toBe('2h 19m');
    expect(formatRuntime(120)).toBe('2h');
    expect(formatRuntime(48)).toBe('48m');
  });

  it('returns a dash for missing values', () => {
    expect(formatRuntime(null)).toBe('—');
    expect(formatRuntime(0)).toBe('—');
    expect(formatRuntime(undefined)).toBe('—');
  });
});

describe('formatMoney', () => {
  it('compacts large numbers', () => {
    expect(formatMoney(100853753)).toBe('$100.9M');
    expect(formatMoney(2_500_000_000)).toBe('$2.50B');
    expect(formatMoney(12_400)).toBe('$12K');
  });

  it('can stay exact', () => {
    expect(formatMoney(1234, false)).toBe('$1,234');
    expect(formatMoney(0)).toBe('—');
  });
});

describe('compactNumber', () => {
  it('shortens vote counts', () => {
    expect(compactNumber(33567)).toBe('33.6K');
    expect(compactNumber(999)).toBe('999');
    expect(compactNumber(2_400_000)).toBe('2.4M');
  });
});

describe('scoreTone', () => {
  it('bands ratings the same way the UI colours them', () => {
    expect(scoreTone(8.4)).toBe('great');
    expect(scoreTone(8)).toBe('great');
    expect(scoreTone(7.9)).toBe('good');
    expect(scoreTone(6.5)).toBe('good');
    expect(scoreTone(5)).toBe('mixed');
    expect(scoreTone(4.4)).toBe('low');
    expect(scoreTone(0)).toBe('low');
  });
});

describe('flagEmoji', () => {
  it('builds a flag from an ISO country code', () => {
    expect(flagEmoji('US')).toBe('🇺🇸');
    expect(flagEmoji('gb')).toBe('🇬🇧');
  });

  it('falls back to a globe for bad input', () => {
    expect(flagEmoji('')).toBe('🌐');
    expect(flagEmoji('USA')).toBe('🌐');
  });
});

describe('truncate', () => {
  it('cuts on a word edge and adds an ellipsis', () => {
    expect(truncate('Fight Club', 40)).toBe('Fight Club');
    expect(truncate('A very long film title indeed', 12)).toBe('A very long…');
  });
});

describe('initials', () => {
  it('takes the first letters of up to two words', () => {
    expect(initials('Brad Pitt')).toBe('BP');
    expect(initials('Cher')).toBe('C');
  });
});

describe('pluralize', () => {
  it('uses the singular for one', () => {
    expect(pluralize(1, 'film')).toBe('1 film');
    expect(pluralize(2, 'film')).toBe('2 films');
    expect(pluralize(2, 'person', 'people')).toBe('2 people');
  });
});

describe('hueFromId', () => {
  it('stays inside the colour wheel', () => {
    [1, 550, 123456].forEach((id) => {
      const hue = hueFromId(id);
      expect(hue).toBeGreaterThanOrEqual(0);
      expect(hue).toBeLessThan(360);
    });
  });
});

describe('isRecent', () => {
  it('compares against a day window', () => {
    const now = new Date();
    const tenDaysAgo = new Date(now.getTime() - 10 * 86_400_000).toISOString().slice(0, 10);
    const twoYearsAgo = new Date(now.getTime() - 730 * 86_400_000).toISOString().slice(0, 10);
    expect(isRecent(tenDaysAgo, 30)).toBe(true);
    expect(isRecent(twoYearsAgo, 30)).toBe(false);
    expect(isRecent(null as unknown as string)).toBe(false);
  });
});

describe('cx', () => {
  it('joins truthy class names', () => {
    expect(cx('a', false, null, undefined, 'b')).toBe('a b');
  });
});
