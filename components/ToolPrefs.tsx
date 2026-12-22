'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DICT, L2, type Locale, localeBase } from '@/lib/i18n';
import { toolTitle, toolDesc } from '@/lib/tool-i18n';
import { EMPTY_PREFS, PREFS_EVENT, readPrefs, recordRecent, toggleFavorite, type Prefs } from '@/lib/prefs';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from './icons';
import { FILES_EVENT, readRecentFiles, type RecentFile } from '@/lib/recent-files';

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

export function FavouriteButton({ id, locale, variant = 'button' }: { id: string; locale: Locale; variant?: 'button' | 'icon' }) {
  const t = DICT[locale] ?? DICT.zh;
  const prefs = usePrefs();
  const on = prefs.favorites.includes(id);
  const label = on ? t.tool.favorited : t.tool.favorite;
  if (variant === 'icon') {
    return (
      <button
        className="ws-icon-btn ws-fav"
        type="button"
        data-on={on}
        aria-pressed={on}
        aria-label={label}
        title={label}
        onClick={() => toggleFavorite(id)}
      >
        <Icon name="star" size={17} />
      </button>
    );
  }
  return (
    <button
      className="btn"
      type="button"
      data-on={on}
      aria-pressed={on}
      onClick={() => toggleFavorite(id)}
    >
      <Icon name="star" size={14} />
      {label}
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
export function PrefsCard({ locale, mode = 'both' }: { locale: Locale; mode?: 'both' | 'favorites' | 'recent' }) {
  const t = DICT[locale] ?? DICT.zh;
  const prefs = usePrefs();
  const base = localeBase(locale);
  const recent = prefs.recent.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  const favorites = prefs.favorites.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  const list = mode === 'favorites' ? favorites : mode === 'recent' ? recent : [...recent, ...favorites];
  if (list.length === 0) return null;
  return (
    <div className="chips">
      {list.map((tool) => (
        <Link key={tool.id} className="chip" href={`${base}/tools/${tool.id}/`}>
          {toolTitle(tool, locale)}
        </Link>
      ))}
    </div>
  );
}

/** Home-page card: the files this browser has opened, with image thumbnails. */
export function RecentFilesCard({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const [files, setFiles] = useState<RecentFile[]>([]);
  useEffect(() => {
    const sync = () => setFiles(readRecentFiles());
    sync();
    window.addEventListener(FILES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FILES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return (
    <div className="rt-card" id="recent">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 className="sh-title" style={{ fontSize: 24 }}>{t.h2.recentFiles}</h2>
        <span className="hint">{files.length}</span>
      </div>
      <p className="sh-sub" style={{ margin: 0 }}>{t.h2.recentFilesSub}</p>
      {files.length === 0 ? (
        <div className="rt-empty"><span><b>{t.h2.recentEmpty}</b><br />{t.h2.recentFilesSub}</span></div>
      ) : (
        <div className="rt-files">
          {files.map((f) => (
            <span className="rt-file" key={f.name + f.at}>
              {f.thumb ? <img src={f.thumb} alt="" /> : <Icon name="file-text" size={18} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Home-page 'Your tools' card: pinned favourites, or an invitation when empty. */
export function FavoritesCard({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const [ready, setReady] = useState(false);
  const prefs = usePrefs();
  const base = localeBase(locale);
  const favorites = prefs.favorites.map((id) => TOOL_MAP.get(id)).filter((tool) => tool !== undefined);
  useEffect(() => { setReady(true); }, []);
  return (
    <div className="rt-card" id="favorites">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 className="sh-title" style={{ fontSize: 24 }}>{t.h2.yourTools}</h2>
        <span className="hint">{favorites.length}</span>
      </div>
      {!ready ? <div className="rt-empty" /> : favorites.length === 0 ? (
        <div className="rt-empty"><span><b>{t.h2.yourEmpty}</b></span></div>
      ) : (
        <div className="chips">
          {favorites.map((tool) => (
            <Link key={tool.id} className="chip" href={`${base}/tools/${tool.id}/`}>{toolTitle(tool, locale)}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
