import { Check, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAsync } from '../lib/hooks';
import { countryName, flagEmoji } from '../lib/format';
import { getRegions } from '../lib/tmdb';
import { settingsStore, useSettings } from '../lib/store';
import { haptic } from '../lib/native';
import { Sheet } from './ui/Sheet';
import { useToast } from './ui/Toast';

const FALLBACK_REGIONS = [
  ['IN', 'India'],
  ['US', 'United States'],
  ['GB', 'United Kingdom'],
  ['CA', 'Canada'],
  ['AU', 'Australia'],
  ['AE', 'United Arab Emirates'],
  ['SG', 'Singapore'],
  ['DE', 'Germany'],
  ['FR', 'France'],
  ['ES', 'Spain'],
  ['IT', 'Italy'],
  ['NL', 'Netherlands'],
  ['BR', 'Brazil'],
  ['MX', 'Mexico'],
  ['JP', 'Japan'],
  ['KR', 'South Korea'],
  ['CN', 'China'],
  ['ZA', 'South Africa'],
  ['NZ', 'New Zealand'],
  ['IE', 'Ireland'],
];

export function RegionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useSettings();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const { data, loading } = useAsync(() => getRegions(), [open], { enabled: open });

  const regions = useMemo(() => {
    const list =
      data?.results?.map((region) => ({
        iso: region.iso_3166_1,
        name: region.english_name || region.native_name || countryName(region.iso_3166_1),
      })) ?? FALLBACK_REGIONS.map(([iso, name]) => ({ iso, name }));
    const term = search.trim().toLowerCase();
    return list
      .filter(
        (region) =>
          !term ||
          region.name.toLowerCase().includes(term) ||
          region.iso.toLowerCase().includes(term),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data, search]);

  const choose = (iso: string, name: string) => {
    settingsStore.set({ region: iso });
    haptic('medium');
    toast(`Streaming region set to ${name}`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Streaming region"
      subtitle="Availability and age ratings follow this country."
    >
      <div className="picker-search">
        <label className="field">
          <Search size={16} className="field__icon" />
          <input
            type="search"
            placeholder="Search countries"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            autoComplete="off"
          />
        </label>
      </div>
      {loading && !data ? (
        <div className="picker-list">
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="skeleton" key={index} style={{ height: 46, borderRadius: 12 }} />
          ))}
        </div>
      ) : regions.length ? (
        <div className="picker-list">
          {regions.map((region) => {
            const active = settings.region === region.iso;
            return (
              <button
                type="button"
                className="picker-item"
                key={region.iso}
                data-active={active}
                onClick={() => choose(region.iso, region.name)}
                data-ripple
              >
                <span className="picker-item__flag">{flagEmoji(region.iso)}</span>
                <span className="picker-item__label">{region.name}</span>
                <span className="picker-item__meta">{region.iso}</span>
                {active && <Check size={16} />}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="picker-empty">No countries match “{search}”.</p>
      )}
    </Sheet>
  );
}

const LANGUAGES = [
  { code: 'en-US', name: 'English', native: 'English' },
  { code: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'bn-IN', name: 'Bengali', native: 'বাংলা' },
  { code: 'mr-IN', name: 'Marathi', native: 'मराठी' },
  { code: 'es-ES', name: 'Spanish', native: 'Español' },
  { code: 'fr-FR', name: 'French', native: 'Français' },
  { code: 'de-DE', name: 'German', native: 'Deutsch' },
  { code: 'it-IT', name: 'Italian', native: 'Italiano' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', native: 'Português' },
  { code: 'ru-RU', name: 'Russian', native: 'Русский' },
  { code: 'ja-JP', name: 'Japanese', native: '日本語' },
  { code: 'ko-KR', name: 'Korean', native: '한국어' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', native: '中文' },
  { code: 'tr-TR', name: 'Turkish', native: 'Türkçe' },
  { code: 'ar-SA', name: 'Arabic', native: 'العربية' },
];

export function LanguageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useSettings();
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  const filtered = LANGUAGES.filter((language) => {
    const term = search.trim().toLowerCase();
    return (
      !term ||
      language.name.toLowerCase().includes(term) ||
      language.native.toLowerCase().includes(term)
    );
  });

  const choose = (code: string, name: string) => {
    settingsStore.set({ language: code });
    haptic('medium');
    toast(`Titles and synopses will show in ${name}.`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Language"
      subtitle="Titles, taglines and synopses prefer this language when TMDB has it."
    >
      <div className="picker-search">
        <label className="field">
          <Search size={16} className="field__icon" />
          <input
            type="search"
            placeholder="Search languages"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            autoComplete="off"
          />
        </label>
      </div>
      <div className="picker-list">
        {filtered.map((language) => {
          const active = settings.language === language.code;
          return (
            <button
              type="button"
              className="picker-item"
              key={language.code}
              data-active={active}
              onClick={() => choose(language.code, language.name)}
              data-ripple
            >
              <span className="picker-item__label">{language.name}</span>
              <span className="picker-item__meta">{language.native}</span>
              {active && <Check size={16} />}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
