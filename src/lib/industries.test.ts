import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INDUSTRY,
  INDUSTRIES,
  LANGUAGE_OPTIONS,
  findIndustry,
  industryForLanguage,
  languageLabel,
} from './industries';

describe('industry catalogue', () => {
  it('leads with Telugu', () => {
    expect(DEFAULT_INDUSTRY.slug).toBe('telugu');
    expect(INDUSTRIES[0].language).toBe('te');
  });

  it('has unique slugs and no duplicate languages', () => {
    const slugs = INDUSTRIES.map((industry) => industry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const languages = INDUSTRIES.map((industry) => industry.language).filter(Boolean);
    expect(new Set(languages).size).toBe(languages.length);
  });

  it('finds an industry by slug', () => {
    expect(findIndustry('telugu')?.name).toBe('Telugu');
    expect(findIndustry('tamil')?.language).toBe('ta');
    expect(findIndustry('nope')).toBeNull();
    expect(findIndustry(undefined)).toBeNull();
  });

  it('maps a film language to its industry', () => {
    expect(industryForLanguage('te')?.slug).toBe('telugu');
    expect(industryForLanguage('ml')?.slug).toBe('malayalam');
    expect(industryForLanguage('ja')).toBeNull();
    expect(industryForLanguage(null)).toBeNull();
  });
});

describe('language options', () => {
  it('lists every Indian language plus English', () => {
    const codes = LANGUAGE_OPTIONS.map((option) => option.code);
    expect(codes).toContain('te');
    expect(codes).toContain('kn');
    expect(codes).toContain('en');
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('labels known codes and ignores unknown ones', () => {
    expect(languageLabel('te')).toBe('Telugu');
    expect(languageLabel('xx')).toBeNull();
    expect(languageLabel(null)).toBeNull();
  });
});
