'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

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

/** Markdown Preview: editor on the left, rendered document on the right (T4). */
export default function MarkdownPreviewPage({ locale }: PageProps) {
  const tool = useTool('markdown-preview');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => sanitizeHtml(tool.result?.html ?? ''), [tool.result?.html]);
  if (!tool.spec) return <ToolLoading />;
  const copyHtml = async () => {
    if (!html) return;
    const ok = await copyText(html);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportHtml = () => {
    if (!html) return;
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'preview.html');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!html} onClick={() => void copyHtml()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : uiText(locale, '复制 HTML', 'Copy HTML')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!html} onClick={exportHtml}>
          <Icon name="download" size={14} />{uiText(locale, '导出 HTML', 'Export HTML')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : html ? 'ok' : undefined}>
        {tool.error ? tool.error : lines(tool.text) + ' ' + c.lines + ' · ' + [...tool.text].length + ' ' + c.chars}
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
            <WsPanel title={uiText(locale, '渲染预览', 'Rendered preview')} meta="HTML">
              <div className="md-preview">
                {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="md-empty">{c.emptyResultTitle}</p>}
              </div>
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
