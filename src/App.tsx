import { Component, Suspense, lazy, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { AmbientProvider } from './components/Ambient';
import { NetBar } from './components/NetBar';
import { RippleLayer } from './components/RippleLayer';
import { TabBar } from './components/TabBar';
import { ToastProvider } from './components/ui/Toast';
import {
  applyScrollIntent,
  currentRouteKey,
  startScrollTracking,
  useRoute,
  type Route,
} from './lib/router';
import { initNative, setExitHandler, exitApp } from './lib/native';

// Every screen is its own chunk: the first paint only pays for the shell and
// the page being opened. Vite splits these automatically.
const HomePage = lazy(() => import('./pages/Home').then((m) => ({ default: m.HomePage })));
const SearchPage = lazy(() => import('./pages/Search').then((m) => ({ default: m.SearchPage })));
const MoviePage = lazy(() => import('./pages/Movie').then((m) => ({ default: m.MoviePage })));
const PersonPage = lazy(() => import('./pages/Person').then((m) => ({ default: m.PersonPage })));
const CollectionPage = lazy(() =>
  import('./pages/Collection').then((m) => ({ default: m.CollectionPage })),
);
const IndustryPage = lazy(() =>
  import('./pages/Industry').then((m) => ({ default: m.IndustryPage })),
);
const WatchlistPage = lazy(() =>
  import('./pages/Watchlist').then((m) => ({ default: m.WatchlistPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.SettingsPage })),
);

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MovieSearch crashed:', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="page" style={{ paddingTop: 120 }}>
          <div className="glass empty" style={{ borderRadius: 28 }}>
            <div className="empty__orb">!</div>
            <h3>Something glitched</h3>
            <p>The interface hit an unexpected error. Reloading usually fixes it.</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => window.location.reload()}
              style={{ marginTop: 12 }}
              data-ripple
            >
              Reload MovieSearch
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function pageKey(route: Route): string {
  switch (route.name) {
    case 'movie':
      return `movie-${route.id}`;
    case 'person':
      return `person-${route.id}`;
    case 'collection':
      return `collection-${route.id}`;
    case 'industry':
      return `industry-${route.slug}`;
    default:
      return route.name;
  }
}

function renderPage(route: Route) {
  switch (route.name) {
    case 'search':
      return <SearchPage route={route} />;
    case 'movie':
      return <MoviePage id={route.id} />;
    case 'person':
      return <PersonPage id={route.id} />;
    case 'collection':
      return <CollectionPage id={route.id} />;
    case 'industry':
      return <IndustryPage slug={route.slug} />;
    case 'watchlist':
      return <WatchlistPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
}

/**
 * Shown while a screen's chunk downloads. Kept deliberately quiet so the glass
 * shell does not flash: it mirrors the shape of a page rather than a spinner.
 */
function PageFallback() {
  return (
    <div className="page page--with-tabbar" style={{ paddingTop: 110 }} aria-busy="true">
      <div className="skeleton" style={{ height: 12, width: 96, borderRadius: 6 }} />
      <div className="skeleton" style={{ height: 32, width: '45%', marginTop: 14, borderRadius: 10 }} />
      <div className="skeleton" style={{ height: 200, marginTop: 26, borderRadius: 24 }} />
      <div className="skeleton" style={{ height: 14, width: '70%', marginTop: 22 }} />
      <div className="skeleton" style={{ height: 14, width: '55%', marginTop: 10 }} />
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const key = currentRouteKey();

  useEffect(() => startScrollTracking(), []);

  useEffect(() => {
    applyScrollIntent(key);
  }, [key]);

  useEffect(() => {
    initNative();
    return setExitHandler(() => {
      exitApp();
    });
  }, []);

  const showTabBar =
    route.name === 'home' ||
    route.name === 'search' ||
    route.name === 'industry' ||
    route.name === 'watchlist' ||
    route.name === 'settings';

  return (
    <ErrorBoundary>
      <AmbientProvider>
        <ToastProvider>
          <RippleLayer />
          <NetBar />
          <div className="app">
            <main className="app-main" key={pageKey(route)}>
              <div className="page-enter">
                <Suspense fallback={<PageFallback />}>{renderPage(route)}</Suspense>
              </div>
            </main>
            {showTabBar && <TabBar route={route} />}
          </div>
        </ToastProvider>
      </AmbientProvider>
    </ErrorBoundary>
  );
}
