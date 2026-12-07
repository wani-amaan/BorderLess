'use client';

import { useCallback, useSyncExternalStore } from 'react';

export interface SavedPair {
  from: string;
  to: string;
}

const INTRO_KEY = 'borderless_intro_dismissed';
const PAIRS_KEY = 'borderless_recent_pairs';
const FAVS_KEY = 'borderless_favorite_pairs';
const PREF_EVENT = 'borderless-prefs-change';

const DEFAULT_PAIRS: SavedPair[] = [
  { from: 'USD', to: 'INR' },
  { from: 'EUR', to: 'USD' },
  { from: 'GBP', to: 'INR' },
  { from: 'USD', to: 'JPY' },
];

const emptySubscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function subscribePrefs(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

function notifyPrefs() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PREF_EVENT));
  }
}

export function useIntroDismissed() {
  const dismissed = useSyncExternalStore(
    subscribePrefs,
    () => {
      if (typeof window === 'undefined') return false;
      return window.localStorage.getItem(INTRO_KEY) === '1';
    },
    () => false
  );

  const dismiss = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(INTRO_KEY, '1');
      notifyPrefs();
    }
  }, []);

  return { dismissed, dismiss };
}

function readPairsJson(key: string, fallback: SavedPair[]): string {
  if (typeof window === 'undefined') return JSON.stringify(fallback);
  return window.localStorage.getItem(key) ?? JSON.stringify(fallback);
}

function parsePairs(raw: string, fallback: SavedPair[]): SavedPair[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter(
      (p): p is SavedPair =>
        Boolean(p) &&
        typeof (p as SavedPair).from === 'string' &&
        typeof (p as SavedPair).to === 'string'
    );
  } catch {
    return fallback;
  }
}

export function useSavedPairs() {
  const recentRaw = useSyncExternalStore(
    subscribePrefs,
    () => readPairsJson(PAIRS_KEY, DEFAULT_PAIRS),
    () => JSON.stringify(DEFAULT_PAIRS)
  );
  const favsRaw = useSyncExternalStore(
    subscribePrefs,
    () => readPairsJson(FAVS_KEY, []),
    () => '[]'
  );

  const recentPairs = parsePairs(recentRaw, DEFAULT_PAIRS);
  const favoritePairs = parsePairs(favsRaw, []);

  const recordPair = useCallback((from: string, to: string) => {
    if (typeof window === 'undefined' || from === to) return;
    const current = parsePairs(readPairsJson(PAIRS_KEY, DEFAULT_PAIRS), DEFAULT_PAIRS);
    const filtered = current.filter((p) => !(p.from === from && p.to === to));
    const updated = [{ from, to }, ...filtered].slice(0, 6);
    window.localStorage.setItem(PAIRS_KEY, JSON.stringify(updated));
    notifyPrefs();
  }, []);

  const toggleFavorite = useCallback((from: string, to: string) => {
    if (typeof window === 'undefined') return;
    const current = parsePairs(readPairsJson(FAVS_KEY, []), []);
    const exists = current.some((p) => p.from === from && p.to === to);
    const updated = exists
      ? current.filter((p) => !(p.from === from && p.to === to))
      : [{ from, to }, ...current].slice(0, 8);
    window.localStorage.setItem(FAVS_KEY, JSON.stringify(updated));
    notifyPrefs();
  }, []);

  const isFavorite = useCallback(
    (from: string, to: string) =>
      favoritePairs.some((p) => p.from === from && p.to === to),
    [favoritePairs]
  );

  return { recentPairs, favoritePairs, recordPair, toggleFavorite, isFavorite };
}
