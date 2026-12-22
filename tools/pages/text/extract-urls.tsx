'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Extract URLs: dual panes with extraction kind and uniqueness controls in the rail (T2). */
export default function ExtractUrlsPage({ locale }: PageProps) {
  const tool = useTool('extract-urls');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('extract-urls')!, locale);
  const out = tool.result?.text ?? '';
  const found = out ? out.split('\n').filter(Boolean).length : 0;
  const kind = String(tool.opts.kind ?? 'urls');
  const kindField = tool.field('kind');
  const kindLabel = specText(locale, kindField?.options?.find((o) => o.value === kind)?.label) || kind;
  const countLabel = `${found} ${uiText(locale, '项', 'items')}`;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : found ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.text.trim() ? countLabel : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={out ? countLabel : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="kind" />
            <FieldControl tool={tool} locale={locale} name="unique" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '找到', 'Found')}</span><strong>{found}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Extract')}</span><strong>{kindLabel}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.emptyResultBody}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
