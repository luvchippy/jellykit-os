'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/icons';
import { CATEGORY_MAP, categoryName, categoryTagline } from '@/lib/categories';
import { DICT, type Locale } from '@/lib/i18n';
import { uiText } from '@/lib/custom-i18n';
import { NAV_CATEGORIES, NAV_SITES, NAV_TAG_LABEL, navText, type NavFilter } from '@/lib/nav-sites';

const COPY = {
  zh: {
    lead: '精选实用网站，点击卡片即可在新标签页打开。',
    search: '搜索网站名称、域名或介绍…',
    all: '全部',
    open: '访问',
    empty: '没有匹配的网站，换个关键词或分类试试。',
    reset: '清除筛选',
    count: '个网站',
    note: '这些网站由第三方运营，卡片会直接跳转到对应网站。',
  },
  en: {
    lead: 'Hand-picked useful websites — click a card to open it in a new tab.',
    search: 'Search by name, domain or description…',
    all: 'All',
    open: 'Visit',
    empty: 'No matching sites. Try another keyword or category.',
    reset: 'Clear filters',
    count: 'sites',
    note: 'These sites are run by third parties; each card opens the site directly.',
  },
  ja: {
    lead: '厳選した便利なサイト集。カードをクリックすると新しいタブで開きます。',
    search: 'サイト名・ドメイン・説明で検索…',
    all: 'すべて',
    open: '開く',
    empty: '一致するサイトがありません。キーワードやカテゴリを変えてください。',
    reset: '絞り込みを解除',
    count: '件のサイト',
    note: '各サイトは第三者が運営しています。カードをクリックすると直接サイトへ移動します。',
  },
  ko: {
    lead: '엄선한 유용한 사이트 모음. 카드를 클릭하면 새 탭에서 열립니다.',
    search: '사이트 이름, 도메인, 설명 검색…',
    all: '전체',
    open: '방문',
    empty: '일치하는 사이트가 없습니다. 다른 키워드나 분류를 시도해 보세요.',
    reset: '필터 지우기',
    count: '개 사이트',
    note: '각 사이트는 제3자가 운영하며, 카드를 클릭하면 해당 사이트로 바로 이동합니다.',
  },
  ru: {
    lead: 'Отобранные полезные сайты — нажмите на карточку, чтобы открыть сайт в новой вкладке.',
    search: 'Поиск по названию, домену или описанию…',
    all: 'Все',
    open: 'Открыть',
    empty: 'Ничего не найдено. Попробуйте другой запрос или категорию.',
    reset: 'Сбросить фильтры',
    count: 'сайтов',
    note: 'Сайтами управляют третьи лица; карточка открывает сайт напрямую.',
  },
} as const;

type Copy = (typeof COPY)['zh'];

function copyFor(locale: Locale): Copy {
  return (COPY as unknown as Record<string, Copy>)[locale] ?? COPY.en;
}

function matchesQuery(site: (typeof NAV_SITES)[number], query: string): boolean {
  if (!query) return true;
  const hay = [
    site.name.zh, site.name.en, site.name.ja, site.name.ko, site.name.ru,
    site.desc.zh, site.desc.en, site.desc.ja, site.desc.ko, site.desc.ru,
    site.host, site.url,
  ].join(' ').toLowerCase();
  return hay.includes(query);
}

/**
 * Navigation hub: one card per sub-category (全部 / 资源 / 安全 · CTF / 开发 / 工具 /
 * 学习 / 娱乐) plus the matching website cards. Used both on /navigation/ and on
 * the /tools/useful-sites/ workspace page.
 */
function filterFromLocation(): NavFilter {
  if (typeof window === 'undefined') return 'all';
  try {
    const hash = window.location.hash.replace(/^#/, '');
    const fromHash = hash.startsWith('cat-') ? hash.slice(4) : '';
    const fromQuery = new URLSearchParams(window.location.search).get('tag') || '';
    const candidate = fromHash || fromQuery;
    return NAV_CATEGORIES.some((cat) => cat.id === candidate) ? (candidate as NavFilter) : 'all';
  } catch {
    return 'all';
  }
}

export function UsefulSitesView({ locale, showHero = true }: { locale: Locale; showHero?: boolean }) {
  const c = copyFor(locale);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<NavFilter>('all');

  // The sidebar links straight to a category with /navigation/#cat-<tag>, so the
  // filter is restored on load and whenever the hash changes (e.g. clicking a
  // sidebar entry while already on the navigation page).
  useEffect(() => {
    const sync = () => setFilter(filterFromLocation());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const chooseFilter = (next: NavFilter) => {
    setFilter(next);
    try {
      const url = new URL(window.location.href);
      url.hash = next === 'all' ? '' : 'cat-' + next;
      url.searchParams.delete('tag');
      window.history.replaceState(null, '', url.toString());
    } catch { /* history can be restricted */ }
  };

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = { all: NAV_SITES.length };
    for (const site of NAV_SITES) counts[site.tag] = (counts[site.tag] ?? 0) + 1;
    return counts;
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NAV_SITES.filter((site) => (filter === 'all' || site.tag === filter) && matchesQuery(site, q));
  }, [query, filter]);

  const filtered = filter !== 'all' || query.trim() !== '';
  const reset = () => { setQuery(''); chooseFilter('all'); };

  return (
    <div className="nav-page">
      {showHero && (
        <section className="nav-hero" aria-labelledby="nav-hero-title">
          <div className="nav-hero-glow" aria-hidden />
          <div className="nav-hero-copy">
            <span className="nav-hero-icon" aria-hidden><Icon name="link" size={22} strokeWidth={2.4} /></span>
            <div>
              <h2 id="nav-hero-title">{navText({ zh: '实用网站导航', en: 'Useful Sites', ja: 'おすすめサイト', ko: '유용한 사이트', ru: 'Полезные сайты' }, locale)}</h2>
              <p>{c.lead}</p>
            </div>
          </div>
          <div className="nav-hero-count">
            <b>{NAV_SITES.length}</b>
            <span>{c.count}</span>
          </div>
        </section>
      )}

      <div className="nav-cats" role="group" aria-label={c.all}>
        {NAV_CATEGORIES.map((cat) => {
          const on = filter === cat.id;
          const label = cat.id === 'all' ? c.all : navText(NAV_TAG_LABEL[cat.id], locale);
          return (
            <button
              key={cat.id}
              type="button"
              className="nav-cat-card"
              aria-pressed={on}
              data-on={on}
              data-cat={cat.id}
              style={{ ['--site-accent' as string]: cat.accent }}
              onClick={() => chooseFilter(cat.id)}
            >
              <span className="nav-cat-icon" aria-hidden><Icon name={cat.icon} size={17} /></span>
              <span className="nav-cat-body">
                <span className="nav-cat-head">
                  <strong>{label}</strong>
                  <i>{tagCounts[cat.id] ?? 0}</i>
                </span>
                <span className="nav-cat-desc">{navText(cat.desc, locale)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="nav-toolbar">
        <label className="nav-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={c.search}
            aria-label={c.search}
            spellCheck={false}
          />
          {query && (
            <button type="button" className="nav-search-clear" aria-label={c.reset} onClick={() => setQuery('')}>
              <Icon name="close" size={13} />
            </button>
          )}
        </label>
        {filtered && (
          <button type="button" className="nav-reset" onClick={reset}>
            <Icon name="close" size={12} />{c.reset}
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div className="nav-grid" data-count={visible.length}>
          {visible.map((site) => (
            <a
              key={site.id}
              className="nav-card"
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              data-tag={site.tag}
              style={{ ['--site-accent' as string]: site.accent }}
            >
              <span className="nav-card-mark" aria-hidden>{site.mark}</span>
              <span className="nav-card-body">
                <span className="nav-card-head">
                  <strong>{navText(site.name, locale)}</strong>
                  <span className="nav-card-host">{site.host}</span>
                </span>
                <span className="nav-card-desc">{navText(site.desc, locale)}</span>
                <span className="nav-card-foot">
                  <span className="nav-card-tag">{navText(NAV_TAG_LABEL[site.tag], locale)}</span>
                  <span className="nav-card-go">{c.open}<Icon name="arrow-up-right" size={13} /></span>
                </span>
              </span>
            </a>
          ))}
        </div>
      ) : (
        <div className="nav-empty">
          <Icon name="search" size={20} />
          <p>{c.empty}</p>
          <button type="button" className="btn" onClick={reset}>{c.reset}</button>
        </div>
      )}

      <p className="nav-note">{c.note}</p>
    </div>
  );
}

/**
 * The /navigation/ category page itself: the standard category hero followed by
 * the category cards and website cards directly (no intermediate tool card).
 */
export function NavigationCategoryView({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const meta = CATEGORY_MAP.get('navigation')!;
  const title = categoryName(meta, locale);
  return (
    <div className="page page--cat">
      <div className="cat-hero" data-cat="navigation">
        <div className="cat-hero-art" aria-hidden>
          <Icon name={meta.icon} size={150} strokeWidth={1.1} />
          <i /><i /><i />
        </div>
        <div className="cat-hero-body">
          <span className="cat-hero-icon" style={{ background: meta.color }}>
            <Icon name={meta.icon} size={22} strokeWidth={2.4} />
          </span>
          <div>
            <div className="eyebrow"><i />{t.home.categories}</div>
            <h1>{title}</h1>
            <p className="sub">{categoryTagline(meta, locale)}</p>
            <div className="cat-hero-meta">
              <span className="pill">{NAV_SITES.length} {uiText(locale, '个网站', 'sites')}</span>
              <span className="pill pill-soft"><Icon name="check" size={12} /> {uiText(locale, '精选收藏', 'Hand-picked')}</span>
            </div>
          </div>
        </div>
      </div>
      <section className="cat-section">
        <UsefulSitesView locale={locale} showHero={false} />
      </section>
    </div>
  );
}
