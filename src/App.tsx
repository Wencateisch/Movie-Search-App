import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { AmbientProvider } from './components/Ambient';
import { NetBar } from './components/NetBar';
import { RippleLayer } from './components/RippleLayer';
import { TabBar } from './components/TabBar';
import { ToastProvider } from './components/ui/Toast';
import { CollectionPage } from './pages/Collection';
import { HomePage } from './pages/Home';
import { MoviePage } from './pages/Movie';
import { PersonPage } from './pages/Person';
import { SearchPage } from './pages/Search';
import { SettingsPage } from './pages/Settings';
import { WatchlistPage } from './pages/Watchlist';
import {
  applyScrollIntent,
  currentRouteKey,
  startScrollTracking,
  useRoute,
  type Route,
} from './lib/router';
import { initNative, setExitHandler, exitApp } from './lib/native';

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
    case 'watchlist':
      return <WatchlistPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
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
              <div className="page-enter">{renderPage(route)}</div>
            </main>
            {showTabBar && <TabBar route={route} />}
          </div>
        </ToastProvider>
      </AmbientProvider>
    </ErrorBoundary>
  );
}
