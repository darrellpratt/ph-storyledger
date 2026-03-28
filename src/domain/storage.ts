import { sampleState } from './sample-data';
import type { AppState } from './types';

export const STORAGE_KEY = 'story-ledger-state-v1';

export function loadState(): AppState {
  if (typeof window === 'undefined') {
    return sampleState;
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return sampleState;
  }

  try {
    return JSON.parse(saved) as AppState;
  } catch {
    return sampleState;
  }
}

export function persistState(state: AppState) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
