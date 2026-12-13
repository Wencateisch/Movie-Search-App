/**
 * Indian cinema, by language.
 *
 * TMDB tags every film with an original language and an origin country, so an
 * "industry" here is just a saved query: Telugu films are
 * `with_original_language=te`, while "All Indian" uses
 * `with_origin_country=IN` so it also catches films whose language TMDB has not
 * labelled.
 */
export interface Industry {
  /** URL segment, e.g. `#/industry/telugu`. */
  slug: string;
  /** English name shown next to the native one. */
  name: string;
  /** Name in its own script, used as the display title. */
  native: string;
  /** ISO 639-1 code, or null for "every Indian language". */
  language: string | null;
  /** Adjective used in sentences, e.g. “Tamil films”. */
  adjective: string;
  /** One line on what makes this industry distinct. */
  blurb: string;
  /** Sample titles, used only as a hint in the empty state. */
  hallmarks: string;
}

export const INDUSTRIES: Industry[] = [
  {
    slug: 'telugu',
    name: 'Telugu',
    adjective: 'Telugu',
    native: 'తెలుగు',
    language: 'te',
    blurb: 'Tollywood — Hyderabad’s mass-action spectacles, epic fantasy and family dramas.',
    hallmarks: 'RRR, Baahubali, Pushpa, Eega',
  },
  {
    slug: 'indian',
    name: 'All Indian',
    adjective: 'Indian',
    native: 'భారతీయ సినిమా',
    language: null,
    blurb: 'Every Indian language and era in one place, from the first talkies to this week’s releases.',
    hallmarks: 'one catalogue across every industry',
  },
  {
    slug: 'tamil',
    name: 'Tamil',
    adjective: 'Tamil',
    native: 'தமிழ்',
    language: 'ta',
    blurb: 'Kollywood — Chennai’s stars, composers and long-running theatrical hits.',
    hallmarks: 'Vikram, Nayakan, Kaithi, Jailer',
  },
  {
    slug: 'hindi',
    name: 'Hindi',
    adjective: 'Hindi',
    native: 'हिन्दी',
    language: 'hi',
    blurb: 'Bollywood and beyond — Mumbai’s musical blockbusters, thrillers and indie drama.',
    hallmarks: 'Sholay, Lagaan, Dangal, Gully Boy',
  },
  {
    slug: 'malayalam',
    name: 'Malayalam',
    adjective: 'Malayalam',
    native: 'മലയാളം',
    language: 'ml',
    blurb: 'Mollywood — Kerala’s character-driven cinema, celebrated for writing and realism.',
    hallmarks: 'Drishyam, Kumbalangi Nights, Jallikattu',
  },
  {
    slug: 'kannada',
    name: 'Kannada',
    adjective: 'Kannada',
    native: 'ಕನ್ನಡ',
    language: 'kn',
    blurb: 'Sandalwood — Bengaluru’s bold new wave and the KGF phenomenon.',
    hallmarks: 'KGF, Kantara, Lucia, 777 Charlie',
  },
  {
    slug: 'bengali',
    name: 'Bengali',
    adjective: 'Bengali',
    native: 'বাংলা',
    language: 'bn',
    blurb: 'Tollygunge and beyond — from Satyajit Ray’s classics to contemporary Kolkata.',
    hallmarks: 'Pather Panchali, Charulata, Piku',
  },
  {
    slug: 'marathi',
    name: 'Marathi',
    adjective: 'Marathi',
    native: 'मराठी',
    language: 'mr',
    blurb: 'Mumbai’s other cinema — sharp social drama and a thriving independent scene.',
    hallmarks: 'Sairat, Court, Fandry, Natsamrat',
  },
  {
    slug: 'punjabi',
    name: 'Punjabi',
    adjective: 'Punjabi',
    native: 'ਪੰਜਾਬੀ',
    language: 'pa',
    blurb: 'Punjab’s own industry — comedy, romance and music-led storytelling.',
    hallmarks: 'Chaar Sahibzaade, Qismat, Jatt & Juliet',
  },
  {
    slug: 'gujarati',
    name: 'Gujarati',
    adjective: 'Gujarati',
    native: 'ગુજરાતી',
    language: 'gu',
    blurb: 'Gujarat’s growing industry, from folk-rooted drama to mainstream comedy.',
    hallmarks: 'Chhello Divas, Hellaro, Karsandas Pay & Use',
  },
];

export const DEFAULT_INDUSTRY = INDUSTRIES[0];

export function findIndustry(slug: string | undefined): Industry | null {
  if (!slug) return null;
  return INDUSTRIES.find((industry) => industry.slug === slug) ?? null;
}

/** Language codes offered as a quick filter on the search screen. */
export const LANGUAGE_OPTIONS: Array<{ code: string; label: string }> = [
  ...INDUSTRIES.filter((industry) => industry.language !== null).map((industry) => ({
    code: industry.language as string,
    label: industry.name,
  })),
  { code: 'en', label: 'English' },
];

export function languageLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  return LANGUAGE_OPTIONS.find((option) => option.code === code)?.label ?? null;
}

/** The industry page for a film's original language, when one exists. */
export function industryForLanguage(code: string | null | undefined): Industry | null {
  if (!code) return null;
  return INDUSTRIES.find((industry) => industry.language === code) ?? null;
}
