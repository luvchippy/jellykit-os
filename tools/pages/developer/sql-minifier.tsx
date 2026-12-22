'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** SQL Minifier: two SQL editors with a compression stats rail (T2). */
export default function SqlMinifierPage({ locale }: PageProps) {
  const tool = useTool('sql-minifier');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('sql-minifier')!, locale);
  const out = tool.result?.text ?? '';
  const before = tool.text.length;
  const after = out.length;
  const saved = before > 0 && after > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0;
  const keywords = (tool.text.match(/\b(select|from|where|join|insert|update|delete|values|group|order|having|limit)\b/gi) ?? []).length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? before + ' → ' + after + ' ' + c.chars + ' · ' + saved + '% ' + uiText(locale, '更短', 'smaller') : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="SQL"
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="sql" placeholder={c.inputPlaceholder} ariaLabel="SQL" className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={lines(out) + ' ' + c.lines}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {tool.busy && !out ? (
              <div className="tk-empty-hint">{c.running}</div>
            ) : out ? (
              <CodeEditor value={out} language="sql" readOnly wrap className="ws-code-editor" ariaLabel={title} />
            ) : (
              <div className="tk-empty-hint">{c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '压缩统计', 'Compression')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '压缩前', 'Before')}</span><strong>{before}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '压缩后', 'After')}</span><strong>{after}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '缩减比例', 'Reduction')}</span><strong>{saved}%</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '关键字', 'Keywords')}</span><strong>{keywords}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.localStatus}</p>
        </WsSection>
      </WsAside>
    </>
  );
}