'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DICT, L2, type Locale } from '@/lib/i18n';
import { EMPTY_PREFS, PREFS_EVENT, readPrefs, recordRecent, toggleFavorite, type Prefs } from '@/lib/prefs';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from './icons';

/**
 * Reads localStorage after mount so the static HTML and the first client
 * render agree; the widgets simply render nothing until preferences exist.
 */
export function usePrefs(): Prefs {
  const [prefs, setPrefs] = useState<Prefs>(EMPTY_PREFS);
  useEffect(() => {
    const sync = () => setPrefs(readPrefs());
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return prefs;
}

export function FavouriteButton({ id, locale }: { id: string; locale: Locale }) {
  const t = DICT[locale] ?? DICT.en;
  const prefs = usePrefs();
  const on = prefs.favorites.includes(id);
  return (
    <button
      className="btn"
      type="button"
      data-on={on}
      aria-pressed={on}
      onClick={() => toggleFavorite(id)}
    >
      <Icon name="star" size={14} />
      {on ? t.tool.favorited : t.tool.favorite}
    </button>
  );
}

/** Records a visit; renders nothing. */
export function RecentRecorder({ id }: { id: string }) {
  useEffect(() => {
    recordRecent(id);
  }, [id]);
  return null;
}

/**
 * Home-page card listing recent and favourite tools as compact chips.
 * Two quick-row rails pushed the favourites below the fold on a 1440x913
 * viewport, so both lists share one card and wrap as chips instead.
 * Rendered only after mount, so static HTML stays identical.
 */
export function PrefsCard({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.en;
  const prefs = usePrefs();
  const base = locale === 'en' ? '' : '/' + locale;
  const recent = prefs.recent.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  const favorites = prefs.favorites.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  if (recent.length === 0 && favorites.length === 0) return null;

  const chips = (list: typeof recent) =>
    list.map((tool) => (
      <Link key={tool.id} className="chip" href={`${base}/tools/${tool.id}/`}>
        {tool.title[L2(locale)]}
      </Link>
    ));

  return (
    <div className="card rail-card">
      <div id="recent">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="label">{t.nav.recent}</span>
          <span className="hint">{recent.length}</span>
        </div>
        <div className="chips">{recent.length ? chips(recent) : <span className="hint">—</span>}</div>
      </div>
      <div id="favorites">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="label">{t.nav.favorites}</span>
          <span className="hint">{favorites.length}</span>
        </div>
        <div className="chips">{favorites.length ? chips(favorites) : <span className="hint">—</span>}</div>
      </div>
    </div>
  );
}
