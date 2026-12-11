import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { imageUrl } from '../lib/tmdb';
import { settingsStore, useSettings } from '../lib/store';

interface AmbientApi {
  setStill: (url: string) => void;
}

const AmbientContext = createContext<AmbientApi>({ setStill: () => undefined });

export function useAmbientStill(path: string | null | undefined, size: 'w780' | 'w1280' = 'w1280') {
  const { setStill } = useContext(AmbientContext);
  useEffect(() => {
    if (!path) return;
    setStill(imageUrl(path, size));
  }, [path, setStill, size]);
}

/**
 * The room around the app: deep space, drifting light and the blurred still
 * of whatever you are looking at. Film grain keeps it from feeling digital.
 */
export function AmbientProvider({ children }: { children: ReactNode }) {
  const [still, setStill] = useState('');
  const settings = useSettings();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.glass = settings.glassIntensity;
    root.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  }, [settings.glassIntensity, settings.reduceMotion]);

  const api = useMemo<AmbientApi>(() => ({ setStill }), []);

  // A gentle default glow for the very first paint.
  useEffect(() => {
    const stored = settingsStore.get();
    document.documentElement.dataset.glass = stored.glassIntensity;
  }, []);

  return (
    <AmbientContext.Provider value={api}>
      <div className="stage" aria-hidden="true">
        <div
          className="stage__still"
          data-visible={Boolean(still)}
          style={still ? { backgroundImage: `url(${still})` } : undefined}
        />
        <div className="stage__glow stage__glow--a" />
        <div className="stage__glow stage__glow--b" />
        <div className="stage__glow stage__glow--c" />
        <div className="stage__veil" />
        <div className="stage__grain" />
      </div>
      {children}
    </AmbientContext.Provider>
  );
}
