import { motion } from 'framer-motion';
import { Bookmark, Clapperboard, Compass, Search, Settings2 } from 'lucide-react';
import { useWatchlist } from '../lib/store';
import type { Route } from '../lib/router';
import { haptic } from '../lib/native';

const tabs = [
  { key: 'home', label: 'Discover', href: '/', icon: Compass },
  { key: 'search', label: 'Search', href: '/search', icon: Search },
  { key: 'industry', label: 'India', href: '/india', icon: Clapperboard },
  { key: 'watchlist', label: 'Saved', href: '/watchlist', icon: Bookmark },
  { key: 'settings', label: 'Settings', href: '/settings', icon: Settings2 },
] as const;

export function TabBar({ route }: { route: Route }) {
  const watchlist = useWatchlist();

  return (
    <div className="tabbar-wrap">
      <nav className="tabbar" aria-label="Primary">
        {tabs.map((tab) => {
          const active = route.name === tab.key;
          const Icon = tab.icon;
          const isWatchlist = tab.key === 'watchlist';
          return (
            <a
              key={tab.key}
              className="tab"
              href={`#${tab.href}`}
              data-active={active}
              data-ripple
              data-haptic
              aria-current={active ? 'page' : undefined}
              onClick={() => haptic('light')}
            >
              {active && (
                <motion.span
                  className="tab__thumb"
                  layoutId="tab-thumb"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                />
              )}
              <span className="tab__icon">
                <Icon size={19} strokeWidth={active ? 2.15 : 1.75} />
                {isWatchlist && watchlist.length > 0 && <i className="tab__dot" />}
              </span>
              <span className="tab__label">{tab.label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
