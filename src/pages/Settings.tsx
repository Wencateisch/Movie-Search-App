import {
  ChevronRight,
  Database,
  ExternalLink,
  Github,
  Globe2,
  KeyRound,
  Languages,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { LanguageSheet, RegionSheet } from '../components/PickerSheets';
import { Segmented } from '../components/ui/Segmented';
import { useToast } from '../components/ui/Toast';
import { useDocumentTitle } from '../lib/hooks';
import { cacheClear, cacheStats } from '../lib/cache';
import { countryName, flagEmoji } from '../lib/format';
import { APP_VERSION } from '../lib/tmdb';
import { haptic, isNative, shareContent } from '../lib/native';
import { settingsStore, useSettings } from '../lib/store';

function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="switch"
      data-on={on}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        haptic('light');
        onChange(!on);
      }}
      data-ripple
    >
      <span className="switch__knob" />
    </button>
  );
}

export function SettingsPage() {
  useDocumentTitle('Settings');
  const settings = useSettings();
  const { toast } = useToast();
  const [regionOpen, setRegionOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState(settings.apiKey);
  const [stats, setStats] = useState(() => cacheStats());

  const languageLabel = settings.language.startsWith('hi')
    ? 'हिन्दी'
    : settings.language.startsWith('ta')
      ? 'தமிழ்'
      : settings.language.startsWith('te')
        ? 'తెలుగు'
        : new Intl.DisplayNames(['en'], { type: 'language' }).of(settings.language.split('-')[0]) ??
          settings.language;

  const saveKey = () => {
    const trimmed = keyDraft.trim();
    settingsStore.set({ apiKey: trimmed });
    cacheClear();
    setStats(cacheStats());
    haptic('medium');
    toast(trimmed ? 'Personal API key saved' : 'Reverted to the built-in key');
  };

  const clearCache = () => {
    cacheClear();
    setStats(cacheStats());
    haptic('medium');
    toast('Cached data cleared');
  };

  const onShareApp = async () => {
    const ok = await shareContent({
      title: 'MovieSearch',
      text: 'Look up any film, its cast and crew, trailers and where it streams.',
      url: isNative ? 'https://github.com/Wencateisch/Movie-Search-App' : window.location.href,
      dialogTitle: 'Share MovieSearch',
    });
    if (ok) toast('Link ready to share');
  };

  return (
    <div className="page page--with-tabbar settings-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Make it yours</span>
          <h1>Settings</h1>
          <p>Region, language, motion, and the data behind the glass.</p>
        </div>
      </header>

      <div className="settings-stack">
        <section className="settings-card glass">
          <h2 className="settings-card__title">
            <Sparkles size={13} /> Appearance
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Glass intensity</strong>
              <span>How much the interface frosts what is underneath.</span>
            </div>
            <div className="setting-row__control">
              <Segmented
                items={[
                  { value: 'soft', label: 'Soft' },
                  { value: 'regular', label: 'Regular' },
                  { value: 'bold', label: 'Bold' },
                ]}
                value={settings.glassIntensity}
                onChange={(value) => {
                  settingsStore.set({ glassIntensity: value as 'soft' | 'regular' | 'bold' });
                  haptic('light');
                }}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Reduce motion</strong>
              <span>Calms the ambient light, ripples and page transitions.</span>
            </div>
            <Toggle
              on={settings.reduceMotion}
              onChange={(value) => settingsStore.set({ reduceMotion: value })}
              label="Reduce motion"
            />
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Haptic feedback</strong>
              <span>Small taps on the phone when you press something.</span>
            </div>
            <Toggle
              on={settings.haptics}
              onChange={(value) => settingsStore.set({ haptics: value })}
              label="Haptic feedback"
            />
          </div>
        </section>

        <section className="settings-card glass">
          <h2 className="settings-card__title">
            <Globe2 size={13} /> Region &amp; language
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Where to watch</strong>
              <span>Streaming availability and age ratings use this country.</span>
            </div>
            <button type="button" className="setting-value" onClick={() => setRegionOpen(true)} data-ripple>
              <span>{flagEmoji(settings.region)}</span>
              {countryName(settings.region)}
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Language</strong>
              <span>Titles, taglines and synopses prefer this language.</span>
            </div>
            <button type="button" className="setting-value" onClick={() => setLanguageOpen(true)} data-ripple>
              <Languages size={14} />
              {languageLabel}
              <ChevronRight size={14} />
            </button>
          </div>
        </section>

        <section className="settings-card glass">
          <h2 className="settings-card__title">
            <Database size={13} /> Data &amp; cache
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Cached responses</strong>
              <span>
                {stats.entries} item{stats.entries === 1 ? '' : 's'} ·{' '}
                {(stats.bytes / 1024 / 1024).toFixed(1)} MB stored for instant, offline-friendly access.
              </span>
            </div>
            <button type="button" className="setting-value" onClick={clearCache} data-ripple>
              <Trash2 size={14} /> Clear
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <strong>Prefer the TMDB mirror</strong>
              <span>
                Uses api.tmdb.org first — it keeps working on networks where the main API is blocked.
              </span>
            </div>
            <Toggle
              on={settings.preferMirror}
              onChange={(value) => {
                settingsStore.set({ preferMirror: value });
                cacheClear();
                toast(value ? 'Using api.tmdb.org first' : 'Using api.themoviedb.org first');
              }}
              label="Prefer the TMDB mirror"
            />
          </div>

          <div className="setting-row" style={{ display: 'block' }}>
            <div className="setting-row__text">
              <strong>Personal TMDB API key</strong>
              <span>
                Optional. Add your own v3 key or v4 read token to lift the shared rate limit. Stored only on
                this device.
              </span>
            </div>
            <div className="key-row">
              <label className="field">
                <KeyRound size={15} className="field__icon" />
                <input
                  type="password"
                  placeholder="Paste a TMDB key or bearer token"
                  value={keyDraft}
                  onChange={(event) => setKeyDraft(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn--glass btn--sm"
                  onClick={saveKey}
                  disabled={keyDraft.trim() === settings.apiKey}
                  data-ripple
                >
                  <ShieldCheck size={14} /> Save key
                </button>
                {settings.apiKey && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => {
                      setKeyDraft('');
                      settingsStore.set({ apiKey: '' });
                      cacheClear();
                      setStats(cacheStats());
                      toast('Using the built-in key again');
                    }}
                    data-ripple
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <p className="settings-note">
              Get a free key at{' '}
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--accent)' }}
              >
                themoviedb.org
              </a>
              . Streaming data is by JustWatch and trailers are served from YouTube.
            </p>
          </div>
        </section>

        <section className="settings-card glass">
          <h2 className="settings-card__title">
            <RefreshCw size={13} /> About
          </h2>

          <div className="about-brand">
            <span className="brand__mark">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="7.2" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="12" cy="12" r="2.4" fill="currentColor" />
                <path d="M12 2.2v3M12 18.8v3M2.2 12h3M18.8 12h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <strong>MovieSearch</strong>
              <span>Every film, in focus.</span>
            </div>
          </div>

          <div className="about-links">
            <a
              href="https://github.com/Wencateisch/Movie-Search-App"
              target="_blank"
              rel="noreferrer"
            >
              <Github size={14} /> Source
            </a>
            <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> TMDB
            </a>
            <a href="https://www.justwatch.com" target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> JustWatch
            </a>
            <button type="button" onClick={onShareApp} data-ripple>
              <Share2 size={14} /> Share app
            </button>
          </div>

          <div className="about-version">
            <span>Version {APP_VERSION}</span>
            <span>Built for the love of cinema</span>
          </div>
        </section>
      </div>

      <RegionSheet open={regionOpen} onClose={() => setRegionOpen(false)} />
      <LanguageSheet open={languageOpen} onClose={() => setLanguageOpen(false)} />
    </div>
  );
}
