import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/layout.css';
import './styles/home.css';
import './styles/pages.css';
import './styles/detail.css';
import './styles/person.css';
import './styles/industry.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element missing');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline shell + cached film pages, web only. The Android WebView already
// serves the bundle locally, so registering there would only add cache churn.
const nativeApp = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
  .Capacitor;
if (import.meta.env.PROD && 'serviceWorker' in navigator && !nativeApp?.isNativePlatform?.()) {
  window.addEventListener('load', () => {
    const base = new URL(import.meta.env.BASE_URL, window.location.href);
    navigator.serviceWorker
      .register(`${base.pathname}sw.js`, { scope: base.pathname })
      .catch(() => {
        // A failed registration only costs offline support; never block the app.
      });
  });
}
