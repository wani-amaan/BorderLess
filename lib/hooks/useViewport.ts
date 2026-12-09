'use client';

import { useSyncExternalStore } from 'react';

const NARROW_VIEWPORT_QUERY = '(max-width: 767px)';

function subscribeNarrowViewport(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mql = window.matchMedia(NARROW_VIEWPORT_QUERY);
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', callback);
    return () => mql.removeEventListener('change', callback);
  }
  mql.addListener(callback);
  return () => mql.removeListener(callback);
}

function getNarrowViewportSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

export function useIsNarrowViewport(): boolean {
  return useSyncExternalStore(
    subscribeNarrowViewport,
    getNarrowViewportSnapshot,
    () => false
  );
}
