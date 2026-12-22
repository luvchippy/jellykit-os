'use client';

import { useMemo, useState } from 'react';
import { marked } from 'marked';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const FENCE = String.fromCharCode(96, 96, 96);

function sanitizeHtml(html: string): string {
  if (typeof window === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, iframe, object, embed, form').forEach((node) => node.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      if ((attr.name === 'href' || attr.name === 'src') && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  });
  return doc.body.innerHTML;
}

/** Normalises heading spacing, list markers and blank lines while leaving code fences intact. */
function formatMarkdown(input: string): string {
  const src = input.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let inFence = false;
  for (const raw of src) {
    const line = raw.replace(/[ \t]+$/, '');
    const trimmedStart = line.trimStart();
    if (trimmedStart.startsWith(FENCE) || trimmedStart.startsWith('~~~')) {
      if (!inFence && out.length && out[out.length - 1].trim() !== '') out.push('');
      inFence = !inFence;
      out.push(line);
      if (!inFence) out.push('');
      continue;
    }
    if (inFence) { out.push(line); continue; }
    let next = line;
    const heading = next.match(/^(\s{0,3})(#{1,6})([^#\s].*)$/);
    if (heading) next = heading[1] + heading[2] + ' ' + heading[3];
    const isHeading = /^\s{0,3}#{1,6}\s/.test(next);
    const isList = /^\s*([-*+]|\d+[.)])\s+/.test(next);
    if (isList) next = next.replace(/^(\s*)[*+](\s+)/, '$1-$2');
    if (isHeading && out.length && out[out.length - 1].trim() !== '') out.push('');
    if (isList && out.length && out[out.length - 1].trim() !== '' && !/^\s*([-*+]|\d+[.)])\s+/.test(out[out.length - 1])) out.push('');
    out.push(next);
    if (isHeading) out.push('');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Markdown Formatter: source on the left, normalised markdown or rendered preview on the right (T2). */
export default function MarkdownFormatterPage({ locale }: PageProps) {
  const tool = useTool('markdown-formatter');
  const c = wsCopy(locale);
  const [view, setView] = useState<'code' | 'preview'>('code');
  const [copied, setCopied] = useState(false);
  const formatted = useMemo(() => formatMarkdown(tool.text), [tool.text]);
  const html = useMemo(() => {
    const source = formatted || tool.text;
    if (!source.trim()) return tool.result?.html ?? '';
    try {
      return sanitizeHtml(marked.parse(source, { async: false, gfm: true, breaks: true }) as string);
    } catch {
      return tool.result?.html ?? '';
    }
  }, [formatted, tool.text, tool.result?.html]);
  if (!tool.spec) return <ToolLoading />;
  const copyFormatted = async () => {
    if (!formatted) return;
    const ok = await copyText(formatted);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportMarkdown = () => {
    if (!formatted) return;
    downloadBlob(new Blob([formatted], { type: 'text/markdown;charset=utf-8' }), 'formatted.md');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!formatted} onClick={() => void copyFormatted()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!formatted} onClick={exportMarkdown}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : formatted ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : lines(tool.text) + ' ' + c.lines + ' → ' + lines(formatted) + ' ' + c.lines + ' · ' + [...formatted].length + ' ' + c.chars}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={uiText(locale, '格式化结果', 'Formatted')}
            meta={lines(formatted) + ' ' + c.lines}
            tools={(
              <div className="ws-seg t4-seg" role="radiogroup" aria-label="View">
                <button type="button" role="radio" aria-checked={view === 'code'} className="ws-seg-btn" data-on={view === 'code'} onClick={() => setView('code')}>Markdown</button>
                <button type="button" role="radio" aria-checked={view === 'preview'} className="ws-seg-btn" data-on={view === 'preview'} onClick={() => setView('preview')}>{uiText(locale, '预览', 'Preview')}</button>
              </div>
            )}
          >
            {view === 'code' ? (
              <textarea className="ws-textarea" readOnly aria-label={uiText(locale, '格式化结果', 'Formatted')} value={formatted} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            ) : (
              <div className="md-preview">
                {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="md-empty">{c.emptyResultTitle}</p>}
              </div>
            )}
          </WsPanel>
        </div>
      </div>
    </>
  );
}
