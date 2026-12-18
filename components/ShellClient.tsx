'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { TOOLS } from '@/lib/registry';
import { CATEGORIES } from '@/lib/categories';
import { DICT, L2, isRtl, localeMeta, type Locale } from '@/lib/i18n';
import { Icon } from './icons';
import { Palette } from './Palette';
import { LocaleMenu } from './LocaleMenu';
import { LocalBadge } from './LocalBadge';
import { registerServiceWorker } from '@/lib/sw';

function useCounts() {
  return useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of TOOLS) counts[t.category] = (counts[t.category] ?? 0) + 1;
    return counts;
  }, []);
}

export function ShellClient({
  locale,
  crumb,
  home,
  children,
}: {
  locale: Locale;
  crumb: string;
  home: string;
  children: React.ReactNode;
}) {
  const t = (DICT[locale] ?? DICT.en);
  const counts = useCounts();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const current = (document.documentElement.dataset.theme as 'light' | 'dark') || 'light';
    setTheme(current);
    document.documentElement.lang = localeMeta(locale).htmlLang;
    document.documentElement.dir = isRtl(locale) ? 'rtl' : 'ltr';
    registerServiceWorker();
  }, [L2(locale)]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('jk-theme', next);
    setTheme(next);
  };

  const base = locale === 'en' ? '' : '/' + locale;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="side-head">
          <Link href={home} className="brand">
            <span className="brand-mark" aria-hidden>
              <i /><i /><i /><i />
            </span>
            <span className="brand-name">{t.brand}</span>
          </Link>
        </div>

        <div className="side-search">
          <span className="s-icon"><Icon name="search" size={15} /></span>
          <input
            readOnly
            placeholder={t.search.placeholder}
            aria-label={t.search.placeholder}
            onClick={() => setPaletteOpen(true)}
            onFocus={() => setPaletteOpen(true)}
          />
          <span className="s-kbd"><kbd>Ctrl</kbd><kbd>K</kbd></span>
        </div>

        <div className="side-scroll">
          <nav className="side-nav">
            <Link className="side-link" data-active="true" href={home}>
              <Icon name="house" size={17} /><span>{t.nav.home}</span>
            </Link>
            <Link className="side-link" href={`${home}#recent`}>
              <Icon name="clock" size={17} /><span>{t.nav.recent}</span>
            </Link>
            <Link className="side-link" href={`${home}#favorites`}>
              <Icon name="star" size={17} /><span>{t.nav.favorites}</span>
            </Link>
          </nav>

          <div className="label" style={{ margin: '18px 0 6px', padding: '0 8px' }}>
            {t.nav.tools}
          </div>
          <div className="side-cats">
            {CATEGORIES.map((cat) => (
              <div className="side-cat" key={cat.id}>
                <Link
                  href={`${base}/${cat.id}/`}
                  style={{ display: 'flex', alignItems: 'center', gap: 9, flex: 1, minWidth: 0, height: '100%' }}
                >
                  <span className="dot" style={{ background: cat.color }}>
                    <Icon name={cat.icon} size={11} strokeWidth={2.6} />
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cat.name[L2(locale)]}
                  </span>
                  <span className="count">{counts[cat.id] ?? 0}</span>
                </Link>
                <span className="chev"><Icon name="chevron" size={13} /></span>
              </div>
            ))}
          </div>
        </div>

        <div className="side-foot">
          <a href="mailto:zht93060@gmail.com">{t.footer.contact}</a>
          <Link href={home}>{t.footer.privacy}</Link>
          <Link href={home}>{t.footer.settings}</Link>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="crumb">{crumb}</span>
          <span className="spacer" />
          <LocaleMenu
            current={locale}
            label={localeMeta(locale).label}
            searchLabel={t.localeMenu.search}
            emptyLabel={t.localeMenu.empty}
          />
          <LocalBadge
            copy={{
              label: t.localBadge,
              title: t.localPop.title,
              body: t.localPop.body,
              points: t.localPop.points,
              foot: t.localPop.foot,
            }}
          />
          <button className="icon-btn" onClick={toggleTheme} aria-label={t.themeToggle} type="button">
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
          </button>
        </header>

        <div className="scroll">{children}</div>
      </div>

      {paletteOpen && (
        <Palette locale={locale} onClose={() => setPaletteOpen(false)} />
      )}
    </div>
  );
}
