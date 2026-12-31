'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { TOOLS, TOOL_MAP } from '@/lib/registry';
import { CATEGORIES, categoryName } from '@/lib/categories';
import { DICT, L2, isRtl, localeMeta, type Locale, localeBase } from '@/lib/i18n';
import { toolTitle, toolDesc } from '@/lib/tool-i18n';
import type { Tool } from '@/lib/registry';
import { Icon } from './icons';
import { Palette } from './Palette';
import { LocaleMenu } from './LocaleMenu';
import { SkinMenu, type SkinId } from './AppearanceDock';
import { PageDock } from './PageDock';
import { LocalBadge } from './LocalBadge';
import { registerServiceWorker } from '@/lib/sw';
import { NAV_CATEGORIES, NAV_TAG_LABEL, NAV_SITES, navText, type NavTag } from '@/lib/nav-sites';

export const GITHUB_URL = 'https://github.com/luvchippy/jellykit-os';

/** How many tools a sidebar dropdown shows before "see all". */
const MENU_LIMIT = 6;

/** Footer link of the navigation category submenu. */
function uiTextNavAll(locale: Locale): string {
  const map: Record<string, string> = {
    zh: '全部导航站点',
    en: 'All navigation sites',
    ja: 'すべてのナビサイト',
    ko: '모든 내비게이션 사이트',
    ru: 'Все сайты навигации',
  };
  return map[locale] ?? map.en;
}

function useCounts() {
  return useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of TOOLS) counts[t.category] = (counts[t.category] ?? 0) + 1;
    return counts;
  }, []);
}

function useToolsByCategory() {
  return useMemo(() => {
    const map: Record<string, Tool[]> = {};
    for (const t of TOOLS) (map[t.category] ??= []).push(t);
    for (const key of Object.keys(map)) {
      const feats = CATEGORIES.find((c) => c.id === key)?.popular ?? [];
      map[key].sort((a, b) => {
        const ai = feats.indexOf(a.id);
        const bi = feats.indexOf(b.id);
        if (ai !== -1 || bi !== -1) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        return a.title.en.localeCompare(b.title.en);
      });
    }
    return map;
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
  const t = (DICT[locale] ?? DICT.zh);
  const counts = useCounts();
  const byCat = useToolsByCategory();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const pathname = usePathname() || '/';
  const path = pathname.replace(/\/$/, '') || '/';
  const homePath = home.replace(/\/$/, '') || '/';
  const tail = path.slice(homePath === '/' ? 0 : homePath.length).replace(/^\//, '');
  const isHome = path === homePath;
  const toolId = tail.startsWith('tools/') ? tail.split('/')[1] : '';
  const activeCat = toolId ? (TOOL_MAP.get(toolId)?.category ?? '') : tail.split('/')[0];
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [skin, setSkin] = useState<SkinId>('default');

  useEffect(() => {
    const current = (document.documentElement.dataset.theme as 'light' | 'dark') || 'light';
    setTheme(current);
    setSkin(document.documentElement.dataset.skin === 'glass' ? 'glass' : 'default');
    document.documentElement.lang = localeMeta(locale).htmlLang;
    document.documentElement.dir = isRtl(locale) ? 'rtl' : 'ltr';
    registerServiceWorker();
  }, [locale]);

  // The submenu for the category you are on opens by itself, like a tree view.
  useEffect(() => {
    if (activeCat && CATEGORIES.some((c) => c.id === activeCat)) {
      setOpenMenu((prev) => prev ?? activeCat);
    }
  }, [activeCat]);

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

  const changeSkin = (next: SkinId) => {
    setSkin(next);
    document.documentElement.dataset.skin = next;
    try { localStorage.setItem('jk-skin', next); } catch { /* storage can be disabled */ }
  };

  const base = localeBase(locale);
  const catActive = activeCat && CATEGORIES.some((c) => c.id === activeCat) ? activeCat : null;

  return (
    <div className="app" data-tool={toolId ? 'true' : undefined} data-tool-id={toolId || undefined}>
      <aside className="sidebar" data-open={navOpen}>
        <div className="side-head">
          <Link href={home} className="brand" onClick={() => setNavOpen(false)}>
            <span className="brand-mark" aria-hidden>
              <i /><i /><i /><i />
            </span>
            <span className="brand-name">{t.brand}</span>
          </Link>
          <button
            className="icon-btn drawer-close"
            type="button"
            aria-label={t.common.close}
            onClick={() => setNavOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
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
            <Link className="side-link" data-active={isHome} href={home} onClick={() => setNavOpen(false)}>
              <Icon name="house" size={17} /><span>{t.nav.home}</span>
            </Link>
            <Link className="side-link" href={home + '#recent'} onClick={() => setNavOpen(false)}>
              <Icon name="clock" size={17} /><span>{t.nav.recent}</span>
            </Link>
            <Link className="side-link" href={home + '#favorites'} onClick={() => setNavOpen(false)}>
              <Icon name="star" size={17} /><span>{t.nav.favorites}</span>
            </Link>
            <Link className="side-link" href={home + '#all-tools'} onClick={() => setNavOpen(false)}>
              <Icon name="layers" size={17} /><span>{t.home.all}</span>
            </Link>
            <Link className="side-link" href={home + '#about'} onClick={() => setNavOpen(false)}>
              <Icon name="book" size={17} /><span>{t.nav.about}</span>
            </Link>
          </nav>

          <div className="label" style={{ margin: '18px 0 6px', padding: '0 8px' }}>
            {t.nav.tools}
          </div>
          <div className="side-cats">
            {CATEGORIES.map((cat) => {
              const open = openMenu === cat.id;
              const tools = byCat[cat.id] ?? [];
              const shown = tools.slice(0, MENU_LIMIT);
              const subId = 'side-sub-' + cat.id;
              const isNav = cat.id === 'navigation';
              const catCount = isNav ? NAV_SITES.length : (counts[cat.id] ?? 0);
              return (
                <div className="side-group" key={cat.id} data-cat={cat.id} data-open={open} data-active={catActive === cat.id}>
                  <div className="side-cat">
                    <Link
                      href={base + '/' + cat.id + '/'}
                      className="side-cat-main"
                      aria-current={catActive === cat.id ? 'page' : undefined}
                      onClick={() => setNavOpen(false)}
                    >
                      <span className="dot" data-cat={cat.id} style={{ background: cat.color }}>
                        <Icon name={cat.icon} size={12} strokeWidth={2.6} />
                      </span>
                      <span className="side-cat-name">{categoryName(cat, locale)}</span>
                      <span className="count">{catCount}</span>
                    </Link>
                    <button
                      className="side-cat-toggle"
                      type="button"
                      aria-expanded={open}
                      aria-controls={subId}
                      aria-label={(open ? t.nav.collapse : t.nav.expand) + ' ' + categoryName(cat, locale)}
                      onClick={() => setOpenMenu(open ? null : cat.id)}
                    >
                      <Icon name="chevron" size={14} />
                    </button>
                  </div>
                  {open && (
                    <div className="side-sub" id={subId}>
                      {isNav
                        ? NAV_CATEGORIES.filter((item) => item.id !== 'all').map((item) => {
                            const tag = item.id as NavTag;
                            return (
                              <Link
                                key={tag}
                                className="side-sub-link"
                                href={base + '/navigation/#cat-' + tag}
                                onClick={() => setNavOpen(false)}
                              >
                                <i style={{ background: item.accent }} />
                                <span>{navText(NAV_TAG_LABEL[tag], locale)}</span>
                              </Link>
                            );
                          })
                        : shown.map((tool) => (
                            <Link
                              key={tool.id}
                              className="side-sub-link"
                              href={base + '/tools/' + tool.id + '/'}
                              onClick={() => setNavOpen(false)}
                            >
                              <i data-cat={cat.id} style={{ background: cat.color }} />
                              <span>{toolTitle(tool, locale)}</span>
                            </Link>
                          ))}
                      <Link
                        className="side-sub-all"
                        href={base + '/' + cat.id + '/'}
                        onClick={() => setNavOpen(false)}
                      >
                        {isNav ? uiTextNavAll(locale) : t.nav.allOf.replace('{cat}', categoryName(cat, locale))} →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="side-foot">
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="side-foot-link">
            <Icon name="github" size={14} /><span>GitHub</span>
          </a>
          <Link href={base + '/docs/'} onClick={() => setNavOpen(false)} className="side-foot-link">
            <Icon name="book" size={14} /><span>{t.footer.docs}</span>
          </Link>
        </div>
      </aside>

      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn nav-toggle"
            type="button"
            aria-label={t.nav.menu}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((value) => !value)}
          >
            <Icon name={navOpen ? 'close' : 'menu'} size={19} />
          </button>
          <span className="crumb">{crumb}</span>
          <span className="spacer" />
          <button
            className="icon-btn nav-search"
            type="button"
            aria-label={t.search.placeholder}
            onClick={() => setPaletteOpen(true)}
          >
            <Icon name="search" size={18} />
          </button>
          <SkinMenu locale={locale} skin={skin} onSkinChange={changeSkin} />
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

      <PageDock locale={locale} />

      {paletteOpen && (
        <Palette locale={locale} onClose={() => setPaletteOpen(false)} />
      )}
    </div>
  );
}
