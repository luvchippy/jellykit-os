'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CATEGORY_MAP, categoryName } from '@/lib/categories';
import { DICT, L2, type Locale, localeBase } from '@/lib/i18n';
import { toolTitle, toolDesc } from '@/lib/tool-i18n';
import { TOOLS, TOOL_MAP, type Tool } from '@/lib/registry';
import { fill, wsCopy } from '@/lib/ws-copy';
import { Icon } from './icons';
import { LocalBadge } from './LocalBadge';
import { FavouriteButton, RecentRecorder } from './ToolPrefs';
import { WorkspaceContext } from './Workspace';

const GITHUB_ISSUES = 'https://github.com/luvchippy/jellykit-os/issues';
const POPULAR_IDS = ['photo-editor', 'pdf-merge', 'image-compress', 'password-generator', 'json-formatter', 'base64', 'qr-generator', 'extract-urls'];

export function ToolShell({
  tool,
  locale,
  children,
  related,
}: {
  tool: Tool;
  locale: Locale;
  children: React.ReactNode;
  related: Tool[];
}) {
  const t = DICT[locale] ?? DICT.zh;
  const c = wsCopy(locale);
  const cat = CATEGORY_MAP.get(tool.category);
  const catName = cat ? categoryName(cat, locale) : tool.category;
  const base = localeBase(locale);
  const title = toolTitle(tool, locale);
  const desc = toolDesc(tool, locale);
  const vars = { title, desc, cat: catName };
  const sameCategory = TOOLS.filter((item) => item.category === tool.category && item.id !== tool.id);
  const relatedMenu = sameCategory.slice(0, 6);
  const popular = POPULAR_IDS.map((id) => TOOL_MAP.get(id)).filter((item): item is Tool => Boolean(item) && item!.id !== tool.id);

  const [actionsEl, setActionsEl] = useState<HTMLElement | null>(null);
  const [statusEl, setStatusEl] = useState<HTMLElement | null>(null);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const relatedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!relatedOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!relatedRef.current?.contains(event.target as Node)) setRelatedOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRelatedOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [relatedOpen]);

  return (
    <WorkspaceContext.Provider value={{ actionsEl, statusEl }}>
      <div className="page page--tool tool-ws" data-cat={tool.category} data-id={tool.id}>
        <RecentRecorder id={tool.id} />
        <header className="ws-head">
          <Link className="ws-head-back" href={`${base}/${tool.category}/`} aria-label={`${c.relatedTools} · ${catName}`}>
            <Icon name="back" size={18} />
          </Link>
          <span className="ws-tool-icon" data-cat={tool.category} aria-hidden>
            <Icon name={cat?.icon ?? 'wrench'} size={20} strokeWidth={2.3} />
          </span>
          <div className="ws-title">
            <Link className="label ws-crumb" href={`${base}/${tool.category}/`}>{catName}</Link>
            <h1>{title}</h1>
          </div>
          <FavouriteButton id={tool.id} locale={locale} variant="icon" />
          <div className="ws-related-wrap" ref={relatedRef}>
            <button
              type="button"
              className="ws-related-btn"
              aria-expanded={relatedOpen}
              aria-controls="ws-related-menu"
              onClick={() => setRelatedOpen((value) => !value)}
            >
              <Icon name="layers" size={15} />
              <span>{c.related}</span>
            </button>
            {relatedOpen && (
              <div className="pop ws-related-pop" id="ws-related-menu" role="menu">
                <div className="ws-related-head">{c.relatedTools}</div>
                {relatedMenu.map((item) => (
                  <Link
                    key={item.id}
                    className="ws-related-item"
                    role="menuitem"
                    href={`${base}/tools/${item.id}/`}
                    onClick={() => setRelatedOpen(false)}
                  >
                    <span className="ws-related-dot" data-cat={item.category}><Icon name={cat?.icon ?? 'wrench'} size={11} /></span>
                    <span>{toolTitle(item, locale)}</span>
                    <Icon name="arrow-right" size={13} />
                  </Link>
                ))}
                <Link className="ws-related-all" href={`${base}/${tool.category}/`} onClick={() => setRelatedOpen(false)}>
                  {fill(c.allCategory, { cat: catName })} →
                </Link>
              </div>
            )}
          </div>
          <div className="ws-head-actions" ref={setActionsEl} />
          <LocalBadge
            copy={{
              label: t.localBadge,
              title: t.localPop.title,
              body: t.localPop.body,
              points: t.localPop.points,
              foot: t.localPop.foot,
            }}
          />
        </header>

        <div className="ws-body">{children}</div>

        <footer className="ws-status">
          <span className="ws-status-left" ref={setStatusEl} />
          <span className="ws-status-right">
            <i className="ws-status-dot" aria-hidden />
            {c.localStatus}
          </span>
        </footer>
      </div>

      <section className="tool-docs" data-cat={tool.category}>
        <div className="tool-docs-inner">
          <div className="tdoc-intro">
            <p className="label">{fill(c.eyebrow, vars)}</p>
            <h2>{fill(c.howTitle, vars)}</h2>
            <p>{fill(c.howLead, vars)}</p>
          </div>

          <ol className="tdoc-steps">
            {c.steps.map((step, index) => (
              <li key={index} className="tdoc-step">
                <span className="tdoc-step-num">{index + 1}</span>
                <p>{fill(step, vars)}</p>
              </li>
            ))}
          </ol>

          <p className="tdoc-also"><strong>{c.alsoUseful}: </strong>{catName.toLowerCase()} · {tool.id.replace(/-/g, ' ')}</p>

          <p className="tdoc-feedback">
            {fill(c.feedback, vars)}{' '}
            <a href={GITHUB_ISSUES} target="_blank" rel="noreferrer">{c.feedbackLink}</a>
          </p>

          <nav className="tdoc-nav" aria-label={c.relatedTools}>
            <h2>{c.relatedTools}</h2>
            <ul>
              {sameCategory.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <Link className="chip tdoc-chip" href={`${base}/tools/${item.id}/`}>{toolTitle(item, locale)}</Link>
                </li>
              ))}
              <li>
                <Link className="chip tdoc-chip tdoc-chip-all" href={`${base}/${tool.category}/`}>
                  {fill(c.allCategory, { cat: catName })} →
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="tdoc-nav" aria-label={c.popularTools}>
            <h2>{c.popularTools}</h2>
            <ul>
              {popular.map((item) => (
                <li key={item.id}>
                  <Link className="chip tdoc-chip" href={`${base}/tools/${item.id}/`}>{toolTitle(item, locale)}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </WorkspaceContext.Provider>
  );
}
