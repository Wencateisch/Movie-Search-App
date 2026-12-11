const LOCALE = 'en-GB';

export function formatRuntime(minutes: number | null | undefined, short = false): string {
  if (!minutes || minutes <= 0) return '—';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (short) return `${hours}h ${mins}m`;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}

export function formatMoney(value: number | null | undefined, compact = true): string {
  if (!value || value <= 0) return '—';
  if (!compact) return `$${value.toLocaleString('en-US')}`;
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string {
  const date = parseDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat(LOCALE, options).format(date);
}

export function formatYear(value: string | null | undefined): string {
  if (!value) return '—';
  return value.slice(0, 4);
}

export function formatLongDate(value: string | null | undefined): string {
  return formatDate(value, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatMonthYear(value: string | null | undefined): string {
  return formatDate(value, { month: 'long', year: 'numeric' });
}

export function countryName(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(iso) ?? iso;
  } catch {
    return iso;
  }
}

export function languageName(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(iso) ?? iso;
  } catch {
    return iso;
  }
}

export function flagEmoji(iso: string): string {
  if (!iso || iso.length !== 2) return '🌐';
  return String.fromCodePoint(
    ...iso
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0)),
  );
}

export function initials(name: string): string {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ageLabel(birthday: string | null, deathday: string | null): string | null {
  if (!birthday) return null;
  const birth = parseDate(birthday);
  if (!birth) return null;
  const end = deathday ? parseDate(deathday) : new Date();
  if (!end) return null;
  let age = end.getFullYear() - birth.getFullYear();
  const monthDiff = end.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && end.getDate() < birth.getDate())) age -= 1;
  if (age < 0 || age > 130) return null;
  return deathday ? `Died aged ${age}` : `${age} years old`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count.toLocaleString('en-US')} ${count === 1 ? singular : plural}`;
}

export function compactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function scoreTone(vote: number): 'great' | 'good' | 'mixed' | 'low' {
  if (vote >= 8) return 'great';
  if (vote >= 6.5) return 'good';
  if (vote >= 4.5) return 'mixed';
  return 'low';
}

export function runtimeHours(minutes: number | null | undefined): string {
  if (!minutes) return '—';
  return `${(minutes / 60).toFixed(1)} hrs`;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/** Small helper for building deterministic, pretty gradients from an id. */
export function hueFromId(id: number): number {
  return (id * 47) % 360;
}

export function isRecent(isoDate: string, days = 45): boolean {
  const date = parseDate(isoDate);
  if (!date) return false;
  return Date.now() - date.getTime() < days * 24 * 60 * 60 * 1000;
}
