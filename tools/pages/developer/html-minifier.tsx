'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** HTML Minifier: strip comments and extra whitespace, with before/after byte stats (T3). */
export default function HtmlMinifierPage({ locale }: PageProps) {
  const tool = useTool('html-minifier');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('html-minifier')!, locale);
  const out = tool.result?.text ?? '';
  const before = new TextEncoder().encode(tool.text).length;
  const after = new TextEncoder().encode(out).length;
  const saved = before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${formatBytes(before)} → ${formatBytes(after)} · ${uiText(locale, '节省', 'Saved')} ${saved}%` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="HTML"
            meta={`${lines(tool.text)} ${c.lines} · ${formatBytes(before)}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor
              value={tool.text}
              onChange={tool.setText}
              language="html"
              placeholder={c.inputPlaceholder}
              ariaLabel="HTML"
            />
          </WsPanel>
          <WsPanel
            title={c.result}
            meta={`${formatBytes(after)} · ${saved}%`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} readOnly language="html" ariaLabel={title} wrap />
            ) : (
              <WsEmpty icon="code" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="ws-stat-grid">
            <div className="ws-stat"><span>{c.input}</span><strong>{formatBytes(before)}</strong></div>
            <div className="ws-stat"><span>{c.result}</span><strong>{formatBytes(after)}</strong></div>
            <div className="ws-stat"><span>{uiText(locale, '节省', 'Saved')}</span><strong>{saved}%</strong></div>
            <div className="ws-stat"><span>{c.lines}</span><strong>{lines(tool.text)} → {lines(out)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.localStatus}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
