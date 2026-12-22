'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TOOLS, TOOL_MAP, type Tool } from '@/lib/registry';
import { CATEGORIES, CATEGORY_MAP, categoryName, categoryTagline, type CategoryMeta } from '@/lib/categories';
import { DICT, localeBase, type Locale } from '@/lib/i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { shortDesc } from '@/lib/format';
import { Icon } from './icons';
import { usePrefs } from './ToolPrefs';

const RECENT_SEARCH_KEY = 'jk-recent-searches';
const SUGGESTED_IDS = ['photo-editor', 'pdf-merge', 'image-compress', 'word-counter', 'json-formatter', 'base64', 'qr-generator', 'hot-platform-parser', 'jwt-studio', 'extract-urls'];

type FlatItem =
  | { key: string; kind: 'tool'; tool: Tool }
  | { key: string; kind: 'category'; cat: CategoryMeta };

export function Palette({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = DICT[locale] ?? DICT.zh;
  const router = useRouter();
  const prefs = usePrefs();
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      if (raw) setRecentSearches(JSON.parse(raw).slice(0, 8));
    } catch { /* storage blocked */ }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const query = q.trim().toLowerCase();

  const matchTool = (tool: Tool): number => {
    if (!query) return 0;
    const title = toolTitle(tool, locale).toLowerCase();
    const desc = toolDesc(tool, locale).toLowerCase();
    const hay = [title, tool.title.en.toLowerCase(), tool.title.zh, tool.id, desc].join(' ');
    if (title === query) return 100;
    if (title.startsWith(query)) return 80;
    if (title.includes(query)) return 60;
    if (tool.id === query) return 70;
    if (tool.id.includes(query)) return 45;
    if (hay.includes(query)) return 20;
    return 0;
  };

  const matchCategory = (cat: CategoryMeta): boolean => {
    if (!query) return false;
    const name = categoryName(cat, locale).toLowerCase();
    const tag = categoryTagline(cat, locale).toLowerCase();
    return name.includes(query) || cat.id.includes(query) || cat.name.en.toLowerCase().includes(query) || tag.includes(query);
  };

  const searchResult = useMemo(() => {
    if (!query) return { categories: [] as CategoryMeta[], groups: [] as { cat: CategoryMeta; tools: Tool[] }[], flat: [] as FlatItem[] };
    const categories = CATEGORIES.filter(matchCategory);
    const scored = TOOLS.map((tool) => ({ tool, score: matchTool(tool) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || toolTitle(a.tool, locale).localeCompare(toolTitle(b.tool, locale)));
    const groups: { cat: CategoryMeta; tools: Tool[] }[] = [];
    for (const cat of CATEGORIES) {
      const tools = scored.filter((x) => x.tool.category === cat.id).slice(0, 12).map((x) => x.tool);
      if (tools.length) groups.push({ cat, tools });
    }
    const flat: FlatItem[] = [
      ...categories.map((cat) => ({ key: 'cat:' + cat.id, kind: 'category' as const, cat })),
      ...groups.flatMap((g) => g.tools.map((tool) => ({ key: 'tool:' + tool.id, kind: 'tool' as const, tool }))),
    ];
    return { categories, groups, flat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, locale]);

  const recentTools = prefs.recent.map((id) => TOOL_MAP.get(id)).filter((x): x is Tool => Boolean(x)).slice(0, 5);
  const suggested = SUGGESTED_IDS.map((id) => TOOL_MAP.get(id)).filter((x): x is Tool => Boolean(x)).slice(0, 8);

  const emptyFlat: FlatItem[] = useMemo(() => [
    ...recentTools.map((tool) => ({ key: 'tool:' + tool.id, kind: 'tool' as const, tool })),
    ...suggested.filter((tool) => !recentTools.some((r) => r.id === tool.id)).map((tool) => ({ key: 'tool:' + tool.id, kind: 'tool' as const, tool })),
    ...CATEGORIES.map((cat) => ({ key: 'cat:' + cat.id, kind: 'category' as const, cat })),
  ], [prefs.recent]);

  const flat = query ? searchResult.flat : emptyFlat;
  const indexByKey = useMemo(() => new Map(flat.map((item, index) => [item.key, index])), [flat]);

  useEffect(() => { setCursor(0); }, [q]);
  useEffect(() => {
    document.querySelector(`[data-search-idx="${cursor}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const rememberSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item !== clean)].slice(0, 8);
      try { localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
      return next;
    });
  };

  const go = (href: string) => {
    rememberSearch(q);
    router.push(href);
    onClose();
  };
  const openTool = (tool: Tool) => go(`${localeBase(locale)}/tools/${tool.id}/`);
  const openCategory = (cat: CategoryMeta) => go(`${localeBase(locale)}/${cat.id}/`);
  const activate = (item: FlatItem | undefined) => {
    if (!item) return;
    if (item.kind === 'tool') openTool(item.tool);
    else openCategory(item.cat);
  };

  const renderToolRow = (tool: Tool, active: boolean, idx: number) => {
    const cat = CATEGORY_MAP.get(tool.category);
    return (
      <button
        key={tool.id}
        type="button"
        className="search-row"
        data-active={active}
        data-search-idx={idx}
        onMouseEnter={() => setCursor(idx)}
        onClick={() => openTool(tool)}
      >
        <span className="search-row-icon" data-cat={tool.category}><Icon name={cat?.icon ?? 'wrench'} size={16} strokeWidth={2.3} /></span>
        <span className="search-row-copy">
          <strong>{toolTitle(tool, locale)}</strong>
          <small>{shortDesc(toolDesc(tool, locale))}</small>
        </span>
        <span className="search-row-cat">{categoryName(cat!, locale)}</span>
        <Icon name="arrow-right" size={14} />
      </button>
    );
  };

  const renderCategoryCard = (cat: CategoryMeta, active: boolean, idx: number) => (
    <button
      key={cat.id}
      type="button"
      className="search-cat-card"
      data-active={active}
      data-search-idx={idx}
      onMouseEnter={() => setCursor(idx)}
      onClick={() => openCategory(cat)}
    >
      <span className="search-row-icon" data-cat={cat.id}><Icon name={cat.icon} size={16} strokeWidth={2.3} /></span>
      <span className="search-row-copy"><strong>{categoryName(cat, locale)}</strong><small>{categoryTagline(cat, locale)}</small></span>
      <Icon name="arrow-right" size={14} />
    </button>
  );

  return (
    <div className="overlay search-overlay" onMouseDown={onClose}>
      <div className="search-modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t.search.title}>
        <div className="search-modal-head">
          <span className="search-modal-icon"><Icon name="search" size={21} /></span>
          <input
            ref={inputRef}
            className="search-modal-input"
            value={q}
            placeholder={t.search.placeholder}
            aria-label={t.search.title}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, Math.max(0, flat.length - 1))); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
              if (e.key === 'Enter') { e.preventDefault(); activate(flat[cursor]); }
              if (e.key === 'Escape') onClose();
            }}
          />
          {q && <button className="search-modal-clear" type="button" aria-label={t.search.clear} onClick={() => { setQ(''); inputRef.current?.focus(); }}><Icon name="close" size={15} /></button>}
          <button className="search-modal-close" type="button" aria-label={t.search.close} onClick={onClose}><kbd>Esc</kbd><Icon name="close" size={17} /></button>
        </div>

        <div className="search-modal-body">
          {query ? (
            searchResult.flat.length === 0 ? (
              <div className="search-empty"><span className="search-empty-icon"><Icon name="search" size={22} /></span><strong>{t.search.empty}</strong><small>{t.search.placeholder}</small></div>
            ) : (
              <>
                {searchResult.categories.length > 0 && (
                  <section className="search-section">
                    <h3 className="search-section-title"><Icon name="layers" size={13} />{t.search.categories}<span>{searchResult.categories.length}</span></h3>
                    <div className="search-cat-grid">
                      {searchResult.categories.map((cat) => { const idx = indexByKey.get('cat:' + cat.id) ?? 0; return renderCategoryCard(cat, cursor === idx, idx); })}
                    </div>
                  </section>
                )}
                {searchResult.groups.map((group) => (
                  <section className="search-section" key={group.cat.id}>
                    <h3 className="search-section-title"><span className="search-section-dot" data-cat={group.cat.id} /><span>{categoryName(group.cat, locale)}</span><span>{group.tools.length}</span></h3>
                    <div className="search-rows">
                      {group.tools.map((tool) => { const idx = indexByKey.get('tool:' + tool.id) ?? 0; return renderToolRow(tool, cursor === idx, idx); })}
                    </div>
                  </section>
                ))}
              </>
            )
          ) : (
            <>
              {recentSearches.length > 0 && (
                <section className="search-section">
                  <h3 className="search-section-title"><Icon name="clock" size={13} />{t.search.recentSearches}<button className="search-section-action" type="button" onClick={() => { setRecentSearches([]); try { localStorage.removeItem(RECENT_SEARCH_KEY); } catch { /* ignore */ } }}>{t.search.clear}</button></h3>
                  <div className="search-chips">
                    {recentSearches.map((term) => <button key={term} type="button" className="search-chip" onClick={() => { setQ(term); inputRef.current?.focus(); }}><Icon name="clock" size={12} />{term}</button>)}
                  </div>
                </section>
              )}
              {recentTools.length > 0 && (
                <section className="search-section">
                  <h3 className="search-section-title"><Icon name="clock" size={13} />{t.search.recentTools}<span>{recentTools.length}</span></h3>
                  <div className="search-rows">
                    {recentTools.map((tool) => { const idx = indexByKey.get('tool:' + tool.id) ?? 0; return renderToolRow(tool, cursor === idx, idx); })}
                  </div>
                </section>
              )}
              <section className="search-section">
                <h3 className="search-section-title"><Icon name="sparkles" size={13} />{t.search.suggested}<span>{suggested.length}</span></h3>
                <div className="search-rows">
                  {suggested.filter((tool) => !recentTools.some((r) => r.id === tool.id)).map((tool) => { const idx = indexByKey.get('tool:' + tool.id) ?? 0; return renderToolRow(tool, cursor === idx, idx); })}
                </div>
              </section>
              <section className="search-section">
                <h3 className="search-section-title"><Icon name="layers" size={13} />{t.search.categories}<span>{CATEGORIES.length}</span></h3>
                <div className="search-cat-grid">
                  {CATEGORIES.map((cat) => { const idx = indexByKey.get('cat:' + cat.id) ?? 0; return renderCategoryCard(cat, cursor === idx, idx); })}
                </div>
              </section>
            </>
          )}
        </div>

        <div className="search-modal-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd>{t.search.hintMove}</span>
          <span><kbd>Enter</kbd>{t.search.hintOpen}</span>
          <span><kbd>Esc</kbd>{t.search.hintClose}</span>
          <span className="search-modal-count">{flat.length} {t.search.tools}</span>
        </div>
      </div>
    </div>
  );
}
