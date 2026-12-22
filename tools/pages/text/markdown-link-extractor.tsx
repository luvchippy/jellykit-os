'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

interface LinkItem { label: string; url: string }

/** Markdown Link Extractor: input on the left, clickable link cards on the right (T4). */
export default function MarkdownLinkExtractorPage({ locale }: PageProps) {
  const tool = useTool('markdown-link-extractor');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('markdown-link-extractor')!, locale);
  const out = tool.result?.text ?? '';
  const items: LinkItem[] = out.split('\n').map((line) => {
    const at = line.indexOf(' -> ');
    return at >= 0 ? { label: line.slice(0, at), url: line.slice(at + 4) } : null;
  }).filter((item): item is LinkItem => item !== null);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : items.length + ' ' + uiText(locale, '提取到的链接', 'Links found')}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={lines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={title}
              meta={items.length + ' ' + uiText(locale, '提取到的链接', 'Links found')}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {items.length ? (
                <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {items.map((item, index) => (
                    <div className="ws-stat" key={index + '-' + item.url} style={{ padding: '10px 12px', gap: 4 }}>
                      <span style={{ textTransform: 'none', letterSpacing: 0, fontSize: 12 }}>{item.label || item.url}</span>
                      {/^https?:\/\//i.test(item.url) ? (
                        <a href={item.url} target="_blank" rel="noreferrer noopener" style={{ fontSize: 12.5, color: 'var(--accent)', wordBreak: 'break-all' }}>{item.url}</a>
                      ) : (
                        <strong style={{ fontSize: 13, wordBreak: 'break-all' }}>{item.url}</strong>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="tk-empty-hint">{tool.text.trim() ? uiText(locale, '未找到链接', 'No links found') : c.emptyResultBody}</div>
              )}
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
