import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { settingsStore } from './store';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform();

/** ------------------------------------------------------------------ */
/** Haptics — makes every tap feel physical                              */
/** ------------------------------------------------------------------ */

export function haptic(style: 'light' | 'medium' | 'heavy' = 'light') {
  if (!isNative) return;
  if (!settingsStore.get().haptics) return;
  try {
    const map = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy,
    } as const;
    void Haptics.impact({ style: map[style] });
  } catch {
    /* not available on this device */
  }
}

/** ------------------------------------------------------------------ */
/** External links                                                      */
/** ------------------------------------------------------------------ */

export async function openLink(url: string) {
  if (!url) return;
  if (isNative) {
    try {
      await Browser.open({ url, presentationStyle: 'popover' });
      return;
    } catch {
      /* fall through to the web behaviour */
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function shareContent(payload: {
  title?: string;
  text?: string;
  url?: string;
  dialogTitle?: string;
}) {
  try {
    if (isNative) {
      await Share.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
        dialogTitle: payload.dialogTitle ?? 'Share',
      });
      return true;
    }
    if (navigator.share) {
      await navigator.share(payload);
      return true;
    }
    if (payload.url) {
      await navigator.clipboard.writeText(payload.url);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/** ------------------------------------------------------------------ */
/** Android hardware back button                                        */
/** ------------------------------------------------------------------ */

type BackHandler = () => boolean;

const backStack: BackHandler[] = [];
let exitHandler: (() => void) | null = null;

/** Register a modal/sheet; returning true means "I handled the back press". */
export function registerBackHandler(handler: BackHandler): () => void {
  backStack.push(handler);
  return () => {
    const index = backStack.lastIndexOf(handler);
    if (index >= 0) backStack.splice(index, 1);
  };
}

export function popBackHandler(): boolean {
  const handler = backStack[backStack.length - 1];
  if (!handler) return false;
  return handler();
}

export function setExitHandler(handler: () => void) {
  exitHandler = handler;
  return () => {
    if (exitHandler === handler) exitHandler = null;
  };
}

export function exitApp() {
  if (isNative) void CapacitorApp.exitApp();
}

let initialized = false;

export function initNative() {
  if (initialized || !isNative) return;
  initialized = true;

  void (async () => {
    try {
      await StatusBar.setStyle({ style: Style.Dark });
      if (platform === 'android') {
        await StatusBar.setOverlaysWebView({ overlay: true });
        await StatusBar.setBackgroundColor({ color: '#00000000' });
      }
    } catch {
      /* older devices */
    }
    try {
      await SplashScreen.hide({ fadeOutDuration: 420 });
    } catch {
      /* ignore */
    }
  })();

  void CapacitorApp.addListener('backButton', () => {
    if (popBackHandler()) return;
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    exitHandler?.();
  });

  // Android sometimes restores a stale WebView scroll position; start at top.
  window.scrollTo(0, 0);
}
