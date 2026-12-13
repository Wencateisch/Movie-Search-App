import { ChevronDown, ExternalLink, MonitorPlay, Ticket, Tv, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { openLink } from '../../lib/native';
import { imageUrl } from '../../lib/tmdb';
import type { Provider, WatchProviderRegion, WatchProviders as ProvidersPayload } from '../../lib/tmdb-types';
import { countryName, flagEmoji } from '../../lib/format';
import { MediaImage } from '../ui/MediaImage';

interface Props {
  data: ProvidersPayload | undefined;
  region: string;
  loading: boolean;
  failed?: boolean;
  onPickRegion: () => void;
  /** Jump straight to another country that does have this film listed. */
  onSelectRegion?: (iso: string) => void;
  title: string;
}

interface Group {
  key: string;
  label: string;
  icon: ReactNode;
  providers: Provider[];
}

function groupsFor(entry: WatchProviderRegion | undefined): Group[] {
  if (!entry) return [];
  return [
    { key: 'flatrate', label: 'Included with your subscriptions', icon: <Tv size={14} />, providers: entry.flatrate ?? [] },
    { key: 'free', label: 'Free', icon: <MonitorPlay size={14} />, providers: entry.free ?? [] },
    { key: 'ads', label: 'Free with ads', icon: <MonitorPlay size={14} />, providers: entry.ads ?? [] },
    { key: 'rent', label: 'Rent', icon: <Wallet size={14} />, providers: entry.rent ?? [] },
    { key: 'buy', label: 'Buy', icon: <Ticket size={14} />, providers: entry.buy ?? [] },
  ].filter((group) => group.providers.length > 0);
}

function ProviderTile({ provider, link }: { provider: Provider; link?: string }) {
  const target = link ?? `https://www.justwatch.com/`;
  return (
    <a
      className="provider-tile"
      href={target}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault();
        void openLink(target);
      }}
      data-ripple
      title={`${provider.provider_name} — opens JustWatch`}
    >
      <span className="provider-tile__logo">
        <MediaImage
          src={imageUrl(provider.logo_path, 'w92')}
          alt={provider.provider_name}
          fallbackLabel={provider.provider_name.slice(0, 2)}
        />
      </span>
      <span className="provider-tile__name">{provider.provider_name}</span>
    </a>
  );
}

export function WatchProviders({
  data,
  region,
  loading,
  failed,
  onPickRegion,
  onSelectRegion,
  title,
}: Props) {
  const entry = data?.results?.[region];
  const groups = groupsFor(entry);
  const link = entry?.link;
  const justWatchSearch = `https://www.justwatch.com/${region.toLowerCase()}/search?q=${encodeURIComponent(title)}`;

  // Sometimes a film simply has no listing in the chosen country while plenty
  // of others do. Offering those countries beats a dead end.
  const elsewhere = Object.entries(data?.results ?? {})
    .filter(([iso, value]) => iso !== region && groupsFor(value).length > 0)
    .map(([iso]) => iso)
    .sort((a, b) => countryName(a).localeCompare(countryName(b)));

  return (
    <section className="detail-section providers" id="watch">
      <div className="section-head">
        <div>
          <h2 className="section-title">Where to watch</h2>
          <p className="section-sub">Legal streaming, rental and purchase options in your region</p>
        </div>
        <button type="button" className="region-button" onClick={onPickRegion} data-ripple>
          <span className="region-button__flag">{flagEmoji(region)}</span>
          <span>{countryName(region)}</span>
          <ChevronDown size={14} />
        </button>
      </div>

      {loading ? (
        <div className="provider-skeleton-row">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="provider-tile provider-tile--skeleton" key={index}>
              <span className="skeleton provider-tile__logo" />
              <span className="skeleton" style={{ width: 54, height: 8, marginTop: 8 }} />
            </div>
          ))}
        </div>
      ) : failed ? (
        <div className="providers-empty glass glass--soft">
          <Tv size={20} />
          <div>
            <strong>Streaming availability is unavailable</strong>
            <p>We couldn’t reach the availability service. Check your connection and try again.</p>
          </div>
          <button type="button" className="btn btn--glass btn--sm" onClick={onPickRegion} data-ripple>
            Change region
          </button>
        </div>
      ) : groups.length > 0 ? (
        <div className="provider-groups">
          {groups.map((group) => (
            <div className="provider-group" key={group.key}>
              <h4 className="provider-group__label">
                {group.icon}
                {group.label}
              </h4>
              <div className="provider-row">
                {group.providers.map((provider) => (
                  <ProviderTile key={`${group.key}-${provider.provider_id}`} provider={provider} link={link} />
                ))}
              </div>
            </div>
          ))}
          <div className="providers__foot">
            <span>
              Availability in {countryName(region)} · data by{' '}
              <a href="https://www.justwatch.com" target="_blank" rel="noreferrer">
                JustWatch
              </a>
            </span>
            <a
              className="section-head__link"
              href={link ?? justWatchSearch}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => {
                event.preventDefault();
                void openLink(link ?? justWatchSearch);
              }}
            >
              All options <ExternalLink size={12} />
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="providers-empty glass glass--soft">
            <Tv size={20} />
            <div>
              <strong>Not streaming in {countryName(region)} right now</strong>
              <p>
                Nothing is listed for this film here. The film may still be in cinemas, awaiting a
                home release, or licensed elsewhere — check JustWatch for the current status.
              </p>
            </div>
            <a
              className="btn btn--glass btn--sm"
              href={justWatchSearch}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => {
                event.preventDefault();
                void openLink(justWatchSearch);
              }}
            >
              JustWatch <ExternalLink size={12} />
            </a>
          </div>

          {elsewhere.length > 0 && (
            <div className="providers-elsewhere">
              <p>
                Listed in {elsewhere.length === 1 ? 'one other region' : `${elsewhere.length} other regions`}
                {' — '}switch to see the options.
              </p>
              <div className="provider-row">
                {elsewhere.slice(0, 6).map((iso) => (
                  <button
                    key={iso}
                    type="button"
                    className="chip chip--sm"
                    onClick={() => (onSelectRegion ? onSelectRegion(iso) : onPickRegion())}
                    data-ripple
                  >
                    <span aria-hidden="true">{flagEmoji(iso)}</span> {countryName(iso)}
                  </button>
                ))}
                {elsewhere.length > 6 && (
                  <button type="button" className="chip chip--sm" onClick={onPickRegion} data-ripple>
                    +{elsewhere.length - 6} more
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
