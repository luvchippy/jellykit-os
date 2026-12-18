/**
 * Client-side preferences: recently used tools and favourites.
 * Nothing leaves the browser - the whole point of the site is that it works
 * offline, so these live in localStorage and are read after mount only.
 */

const KEY = 'jk-prefs';
const RECENT_MAX = 8;

export interface Prefs {
  recent: string[];
  favorites: string[];
}

export const EMPTY_PREFS: Prefs = { recent: [], favorites: [] };
export const PREFS_EVENT = 'jk-prefs';

const clean = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function readPrefs(): Prefs {
  if (typeof window === 'undefined') return EMPTY_PREFS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs> | null;
    return { recent: clean(parsed?.recent), favorites: clean(parsed?.favorites) };
  } catch {
    return EMPTY_PREFS;
  }
}

function writePrefs(prefs: Prefs) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // private mode or a full quota: keep the UI usable instead of throwing
  }
}

export function recordRecent(id: string) {
  if (typeof window === 'undefined') return;
  const prefs = readPrefs();
  const recent = [id, ...prefs.recent.filter((item) => item !== id)].slice(0, RECENT_MAX);
  writePrefs({ ...prefs, recent });
}

/** Returns the new state, so the caller can react without re-reading. */
export function toggleFavorite(id: string): boolean {
  if (typeof window === 'undefined') return false;
  const prefs = readPrefs();
  const on = !prefs.favorites.includes(id);
  const favorites = on ? [id, ...prefs.favorites] : prefs.favorites.filter((item) => item !== id);
  writePrefs({ ...prefs, favorites });
  return on;
}
