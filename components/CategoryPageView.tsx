'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ToolCard } from '@/components/ToolCard';
import { CATEGORY_MAP, categoryName, categoryTagline } from '@/lib/categories';
import { DICT, localeBase, type Locale } from '@/lib/i18n';
import { NavigationCategoryView } from '@/components/UsefulSitesView';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle, toolDesc } from '@/lib/tool-i18n';
import { toolsByCategory, type Tool } from '@/lib/registry';
import type { CategoryId } from '@/lib/registry';
import { formatConversionTools } from '@/lib/tool-groups';
import { Icon } from './icons';
import { shortDesc } from '@/lib/format';

type SortKey = 'recommended' | 'az';

const FORMAT_TAGS: Record<string, RegExp> = {
  image: /image|photo|png|jpg|jpeg|webp|avif|gif|bmp|svg|ico|favicon|crop|resize|compress|filter|thumbnail|mockup|screenshot/i,
  pdf: /pdf/i,
  data: /csv|json|tsv|sql|table|spreadsheet/i,
  text: /text|word|line|case|markdown|string|character/i,
  code: /css|code|html|xml|yaml|json|js|javascript|regex|hash|base64|url|uuid/i,
  media: /video|audio|gif|sound|music|mp3|mp4|webm|microphone|webcam/i,
  file: /zip|file|folder|archive/i,
};

const FORMAT_LABELS: Record<string, Record<string, string>> = {
  image: { zh: '图片', en: 'Image', ja: '画像', ko: '이미지', ru: 'Изображения' },
  pdf: { zh: 'PDF', en: 'PDF', ja: 'PDF', ko: 'PDF', ru: 'PDF' },
  data: { zh: '数据', en: 'Data', ja: 'データ', ko: '데이터', ru: 'Данные' },
  text: { zh: '文本', en: 'Text', ja: 'テキスト', ko: '텍스트', ru: 'Текст' },
  code: { zh: '代码', en: 'Code', ja: 'コード', ko: '코드', ru: 'Код' },
  media: { zh: '媒体', en: 'Media', ja: 'メディア', ko: '미디어', ru: 'Медиа' },
  file: { zh: '文件', en: 'Files', ja: 'ファイル', ko: '파일', ru: 'Файлы' },
};
const formatLabel = (key: string, locale: string) => FORMAT_LABELS[key]?.[locale] ?? FORMAT_LABELS[key]?.en ?? key;

function toolTags(tool: Tool): string[] {
  const hay = tool.id + ' ' + tool.title.en + ' ' + tool.desc.en;
  return Object.entries(FORMAT_TAGS)
    .filter(([, re]) => re.test(hay))
    .map(([k]) => k);
}

export function CategoryPageView({ cat, locale }: { cat: CategoryId; locale: string }) {
  // The Navigation category is a curated website collection: show the category
  // cards and website cards straight on the category page instead of a single
  // intermediate tool card.
  if (cat === 'navigation') return <NavigationCategoryView locale={locale as Locale} />;
  return <CategoryToolsView cat={cat} locale={locale} />;
}

function CategoryToolsView({ cat, locale }: { cat: CategoryId; locale: string }) {
  const t = DICT[locale] ?? DICT.zh;
  const base = localeBase(locale);
  const meta = CATEGORY_MAP.get(cat)!;
  const all = toolsByCategory(cat);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string>('');
  const [convertOnly, setConvertOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('recommended');

  const featured = useMemo(
    () => meta.featured.map((id) => all.find((x) => x.id === id)).filter(Boolean) as Tool[],
    [meta, all],
  );
  const popular = useMemo(
    () => meta.popular.map((id) => all.find((x) => x.id === id)).filter(Boolean) as Tool[],
    [meta, all],
  );
  const conversions = useMemo(() => formatConversionTools(cat), [cat]);
  const conversionIds = useMemo(() => new Set(conversions.map((x) => x.id)), [conversions]);
  const featuredIds = new Set(featured.map((x) => x.id));
  const popularIds = new Set(popular.map((x) => x.id));

  const tags = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tool of all) for (const tg of toolTags(tool)) counts[tg] = (counts[tg] ?? 0) + 1;
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8);
  }, [all]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = all;
    if (q) {
      list = list.filter((tool) =>
        tool.id.includes(q) ||
        [toolTitle(tool, locale), toolDesc(tool, locale), tool.title.en, tool.title.zh, tool.desc.en, tool.desc.zh].join(' ').toLowerCase().includes(q),
      );
    }
    if (tag) list = list.filter((tool) => toolTags(tool).includes(tag));
    if (convertOnly) list = list.filter((tool) => conversionIds.has(tool.id));
    const rank = (tool: Tool) => {
      if (featuredIds.has(tool.id)) return meta.featured.indexOf(tool.id);
      if (popularIds.has(tool.id)) return 100 + meta.popular.indexOf(tool.id);
      return 500;
    };
    list = [...list].sort((a, b) =>
      sort === 'az' ? toolTitle(a, locale).localeCompare(toolTitle(b, locale)) : rank(a) - rank(b) || toolTitle(a, locale).localeCompare(toolTitle(b, locale)),
    );
    return list;
  }, [all, query, tag, convertOnly, conversionIds, sort, meta, featuredIds, popularIds]);

  const anyFilter = Boolean(query.trim() || tag || convertOnly);
  const title = categoryName(meta, locale);

  return (
    <div className="page page--cat">
      <div className="cat-hero" data-cat={cat}>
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
              <span className="pill">{all.length} {uiText(locale, '个工具', 'tools')}</span>
              <span className="pill pill-soft"><Icon name="check" size={12} /> {uiText(locale, '全部本地运行', 'Everything runs locally')}</span>
            </div>
          </div>
        </div>
      </div>

      {featured.length > 0 && (
        <section className="cat-section">
          <div className="rail-head">
            <h2>{t.cat.featured}</h2>
            <span className="hint">{featured.length}</span>
          </div>
          <div className="cat-featured">
            {featured.map((tool, i) => (
              <Link
                key={tool.id}
                href={base + '/tools/' + tool.id + '/'}
                className="card press cat-feat"
                data-large={i === 0}
                style={{ ['--feat' as string]: i === 0 ? meta.color : undefined }}
              >
                <span className="cat-feat-icon" style={{ background: meta.color }}><Icon name={meta.icon} size={i === 0 ? 22 : 17} strokeWidth={2.3} /></span>
                <span className="cat-feat-body">
                  <strong>{toolTitle(tool, locale)}</strong>
                  <em>{shortDesc(toolDesc(tool, locale))}</em>
                </span>
                {i === 0 && (
                  <span className="cat-feat-preview" aria-hidden>
                    <i /><i /><i />
                    <Icon name={meta.icon} size={40} strokeWidth={1.6} />
                  </span>
                )}
                <span className="cat-feat-open">{uiText(locale, '打开', 'Open')} <Icon name="chevron" size={13} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="cat-section">
          <div className="rail-head">
            <h2>{t.cat.popular}</h2>
            <span className="hint">{popular.length}</span>
          </div>
          <div className="cat-popular">
            {popular.map((tool) => (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="card press cat-pop">
                <span className="swatch" style={{ background: meta.color }}><Icon name={meta.icon} size={13} strokeWidth={2.4} /></span>
                <span className="cat-pop-name">{toolTitle(tool, locale)}</span>
                <Icon name="chevron" size={13} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="cat-section" id="format-conversion">
        <div className="rail-head">
          <h2>{uiText(locale, '格式转换', 'Format conversion')}</h2>
          <span className="hint">{conversions.length}</span>
        </div>
        {conversions.length > 0 ? (
          <div className="cat-popular">
            {conversions.map((tool) => (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="card press cat-pop">
                <span className="swatch" style={{ background: meta.color }}><Icon name={meta.icon} size={13} strokeWidth={2.4} /></span>
                <span className="cat-pop-name">{toolTitle(tool, locale)}</span>
                <Icon name="chevron" size={13} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="ws-aside-hint">{uiText(locale, '该分类暂无格式转换工具。', 'No format conversion tools in this category yet.')}</p>
        )}
      </section>

      <section className="cat-section" id="all-tools">
        <div className="rail-head">
          <h2>{t.cat.all.replace('{cat}', title)}</h2>
          <span className="hint">{t.cat.showing.replace('{n}', String(visible.length)).replace('{total}', String(all.length))}</span>
        </div>

        <div className="cat-toolbar card">
          <div className="cat-search">
            <Icon name="search" size={16} />
            <input
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder={t.cat.search.replace('{cat}', title)}
              aria-label={t.cat.search.replace('{cat}', title)}
            />
            {query && <button type="button" className="cat-clear" onClick={() => setQuery('')} aria-label={t.common.clear}><Icon name="close" size={13} /></button>}
          </div>
          <div className="cat-sort">
            <span className="label">{t.cat.sort}</span>
            <button type="button" className="seg" data-active={sort === 'recommended'} onClick={() => setSort('recommended')}>{t.cat.sortRecommended}</button>
            <button type="button" className="seg" data-active={sort === 'az'} onClick={() => setSort('az')}>{t.cat.sortAz}</button>
          </div>
          <div className="cat-tags">
            <span className="label">{t.cat.worksWith}</span>
            <button type="button" className="chip-btn" data-active={!tag} onClick={() => setTag('')}>{t.cat.allFormats}</button>
            {tags.map((tg) => (
              <button key={tg} type="button" className="chip-btn" data-active={tag === tg} onClick={() => setTag(tg)}>{formatLabel(tg, locale)}</button>
            ))}
          </div>
          <div className="cat-tags" id="subcategories">
            <span className="label">{uiText(locale, '小分类', 'Subcategory')}</span>
            <button type="button" className="chip-btn" data-active={!convertOnly} onClick={() => setConvertOnly(false)}>{uiText(locale, '全部', 'All')}</button>
            <button type="button" className="chip-btn" data-active={convertOnly} onClick={() => setConvertOnly(true)}>
              {uiText(locale, '格式转换', 'Format conversion')}{conversions.length ? ` (${conversions.length})` : ''}
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="card stub" style={{ marginTop: 14 }}>
            <h2>{t.cat.searchEmpty}</h2>
            {anyFilter && (
              <button className="btn" type="button" style={{ marginTop: 12 }} onClick={() => { setQuery(''); setTag(''); setConvertOnly(false); }}>
                {t.cat.reset}
              </button>
            )}
          </div>
        ) : (
          <div className="tool-grid" style={{ marginTop: 14 }}>
            {visible.map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
          </div>
        )}
      </section>
    </div>
  );
}