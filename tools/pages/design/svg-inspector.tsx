'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Report {
  ok: boolean;
  error: string;
  viewBox: string;
  width: string;
  height: string;
  total: number;
  tags: { tag: string; count: number }[];
  issues: { label: string; count: number }[];
}

const EMPTY: Report = { ok: false, error: '', viewBox: '', width: '', height: '', total: 0, tags: [], issues: [] };

/** SVG Inspector: a clean editor with summary, element counts and a script/link security report (T3). */
export default function SvgInspectorPage({ locale }: PageProps) {
  const tool = useTool('svg-inspector');
  const c = wsCopy(locale);

  const parsed = useMemo<Report>(() => {
    if (!tool.text.trim() || typeof DOMParser === 'undefined') return EMPTY;
    const doc = new DOMParser().parseFromString(tool.text, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || doc.getElementsByTagName('parsererror').length > 0 || root.tagName.toLowerCase() === 'parsererror') {
      return { ...EMPTY, error: uiText(locale, '无法解析 SVG，请检查语法。', 'Could not parse this SVG. Check the syntax.') };
    }
    if (root.tagName.toLowerCase() !== 'svg') {
      return { ...EMPTY, error: uiText(locale, '根元素不是 <svg>。', 'The root element is not <svg>.') };
    }
    let nodes: Element[] = [root];
    try {
      nodes = [root, ...Array.from(root.querySelectorAll('*'))];
    } catch {
      nodes = [root];
    }
    const counts = new Map<string, number>();
    let scripts = 0;
    let handlers = 0;
    let jsLinks = 0;
    let external = 0;
    let foreign = 0;
    for (const node of nodes) {
      const tag = (node.tagName || '').toLowerCase();
      if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1);
      if (tag === 'script') scripts += 1;
      if (tag === 'foreignobject') foreign += 1;
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        if (name.startsWith('on')) handlers += 1;
        if ((name === 'href' || name === 'xlink:href') && /^\s*javascript:/i.test(value)) jsLinks += 1;
        if ((name === 'href' || name === 'xlink:href') && /^\s*(https?:)?\/\//i.test(value)) external += 1;
        if (name === 'style' && /url\(\s*['"]?\s*(https?:)?\/\//i.test(value)) external += 1;
      }
    }
    const issues: { label: string; count: number }[] = [];
    if (scripts) issues.push({ label: uiText(locale, '脚本', 'Scripts'), count: scripts });
    if (handlers) issues.push({ label: uiText(locale, '事件属性', 'Event handlers'), count: handlers });
    if (jsLinks) issues.push({ label: uiText(locale, 'javascript: 链接', 'javascript: links'), count: jsLinks });
    if (foreign) issues.push({ label: uiText(locale, 'foreignObject', 'foreignObject'), count: foreign });
    if (external) issues.push({ label: uiText(locale, '外部引用', 'External references'), count: external });
    return {
      ok: true,
      error: '',
      viewBox: root.getAttribute('viewBox') ?? '—',
      width: root.getAttribute('width') ?? '—',
      height: root.getAttribute('height') ?? '—',
      total: nodes.length,
      tags: Array.from(counts.entries()).map(([tag, count]) => ({ tag, count })),
      issues,
    };
  }, [tool.text, locale]);

  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const bytes = new TextEncoder().encode(tool.text).length;
  const lines = tool.text ? tool.text.split(/\r?\n/).length : 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (tool.text.trim() && !parsed.ok) ? 'error' : parsed.ok ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.text.trim() ? c.inputPlaceholder : !parsed.ok ? parsed.error : parsed.total + ' ' + uiText(locale, '个元素', 'elements') + ' · ' + bytes + ' B'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title="SVG"
            meta={bytes + ' B · ' + lines + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea
              className="ws-textarea"
              aria-label="SVG"
              placeholder="<svg viewBox='0 0 100 100'>…</svg>"
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
              wrap="off"
            />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '摘要', 'Summary')}>
          {parsed.ok ? (
            <>
              <div className="tk-result-row" style={{ padding: '7px 0' }}><span>viewBox</span><strong className="mono" style={{ fontSize: 11.5 }}>{parsed.viewBox}</strong></div>
              <div className="tk-result-row" style={{ padding: '7px 0' }}><span>{specText(locale, 'Width')}</span><strong className="mono" style={{ fontSize: 11.5 }}>{parsed.width}</strong></div>
              <div className="tk-result-row" style={{ padding: '7px 0' }}><span>{specText(locale, 'Height')}</span><strong className="mono" style={{ fontSize: 11.5 }}>{parsed.height}</strong></div>
              <div className="tk-result-row" style={{ padding: '7px 0' }}><span>{uiText(locale, '元素数量', 'Elements')}</span><strong>{parsed.total}</strong></div>
              <div className="tk-result-row" style={{ padding: '7px 0' }}><span>{specText(locale, 'Bytes')}</span><strong>{bytes} B</strong></div>
            </>
          ) : (
            <p className="ws-aside-hint">{parsed.error || uiText(locale, '在左侧粘贴 SVG 代码开始检查。', 'Paste SVG code on the left to inspect it.')}</p>
          )}
        </WsSection>
        {parsed.ok && parsed.tags.length > 0 && (
          <WsSection title={uiText(locale, '元素统计', 'Element counts')}>
            {parsed.tags.map((item) => (
              <div key={item.tag} className="tk-result-row" style={{ padding: '6px 0' }}>
                <span className="mono" style={{ fontSize: 12 }}>{item.tag}</span><strong>{item.count}</strong>
              </div>
            ))}
          </WsSection>
        )}
        {parsed.ok && (
          <WsSection title={uiText(locale, '安全检查', 'Security')}>
            {parsed.issues.length ? parsed.issues.map((issue) => (
              <div key={issue.label} className="tk-result-row" style={{ padding: '6px 0' }}>
                <span>{issue.label}</span><strong>{issue.count}</strong>
              </div>
            )) : (
              <p className="ws-aside-hint">{uiText(locale, '未发现脚本、事件属性或外部引用。', 'No scripts, event handlers or external references found.')}</p>
            )}
          </WsSection>
        )}
        <WsSection title={uiText(locale, '引擎报告', 'Engine report')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11.5, border: '1px solid var(--edge)', borderRadius: 'var(--r)' }}>{out || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
