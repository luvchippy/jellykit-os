'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CATEGORY_MAP } from '@/lib/categories';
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
  const t = DICT[L2(locale)] ?? DICT.en;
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

/** Home-page rail listing recent or favourite tools; hidden when empty. */
export function PrefsRail({ locale, kind }: { locale: Locale; kind: 'recent' | 'favorites' }) {
  const t = DICT[L2(locale)] ?? DICT.en;
  const prefs = usePrefs();
  const ids = kind === 'recent' ? prefs.recent : prefs.favorites;
  const tools = ids.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  if (tools.length === 0) return null;
  const base = locale === 'en' ? '' : '/' + locale;

  return (
    <div className="card rail-card" id={kind}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="label">{kind === 'recent' ? t.nav.recent : t.nav.favorites}</span>
        <span className="hint">{tools.length}</span>
      </div>
      <div className="quick-list">
        {tools.map((tool) => {
          const cat = CATEGORY_MAP.get(tool.category);
          return (
            <Link key={tool.id} className="quick-row" href={`${base}/tools/${tool.id}/`}>
              <span className="dot" style={{ background: cat?.color }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tool.title[L2(locale)]}
              </span>
              <span className="cat">{cat?.name[L2(locale)]}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
