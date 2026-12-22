'use client';

import { useMemo, useState } from 'react';
import 'katex/dist/katex.min.css';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** LaTeX Editor: source on the left, live KaTeX render on the right, printable output. */
export default function LatexEditorPage({ locale }: PageProps) {
  const tool = useTool('latex-editor');
  const c = wsCopy(locale);
  const [showSource, setShowSource] = useState(true);
  const html = tool.result?.html ?? '';
  const errors = useMemo(() => {
    const found: string[] = [];
    for (const line of tool.text.split('\n')) {
      if ((line.match(/\\begin\{/g) ?? []).length !== (line.match(/\\end\{/g) ?? []).length) {
        // Environment balance is checked across the whole document too; this is only a hint.
      }
    }
    const begins = tool.text.match(/\\begin\{([^}]+)\}/g) ?? [];
    const ends = tool.text.match(/\\end\{([^}]+)\}/g) ?? [];
    const open = begins.map((v) => v.slice(7, -1));
    const close = ends.map((v) => v.slice(5, -1));
    for (const name of open) if (!close.includes(name)) found.push('Missing \\end{' + name + '}');
    for (const name of close) if (!open.includes(name)) found.push('Missing \\begin{' + name + '}');
    return found;
  }, [tool.text]);

  if (!tool.spec) return <ToolLoading />;

  const print = () => {
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (!win) return;
    win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>LaTeX</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"></head><body style="margin:0;padding:24px;font-family:serif">' + html + '<script>window.onload=function(){window.print()}<\/script></body></html>');
    win.document.close();
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!tool.text} onClick={() => { void copyText(tool.text); }}>
          <Icon name="copy" size={14} />{uiText(locale, '复制源码', 'Copy source')}
        </button>
        <button className="ws-act ws-act-copy" type="button" disabled={!tool.text} onClick={() => downloadBlob(new Blob([tool.text], { type: 'text/x-tex;charset=utf-8' }), 'document.tex')}>
          <Icon name="download" size={14} />.tex
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!html} onClick={print}>
          <Icon name="file-text" size={14} />{uiText(locale, '打印 / PDF', 'Print / PDF')}
        </button>
      </ToolActions>
      <ToolStatus tone={errors.length ? 'error' : html ? 'ok' : undefined}>
        {errors.length ? errors[0] : html ? uiText(locale, '已实时渲染', 'Rendered live') : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Source')}
              meta={`${tool.text.split(/\r?\n/).length} ${c.lines}`}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea latex-source"
                aria-label="LaTeX"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="soft"
              />
            </WsPanel>
            <WsPanel
              title={uiText(locale, '预览', 'Preview')}
              tools={(
                <button className="ws-icon-btn" type="button" title={showSource ? uiText(locale, '隐藏源码', 'Hide source') : uiText(locale, '显示源码', 'Show source')} aria-label="Toggle source" onClick={() => setShowSource((v) => !v)}>
                  <Icon name="code" size={15} />
                </button>
              )}
            >
              <div className="tk-preview" style={{ overflow: 'auto', alignItems: 'block' }}>
                {html ? (
                  <div className="latex-preview" dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                  <div className="tk-empty-hint">{c.emptyResultBody}</div>
                )}
              </div>
            </WsPanel>
          </div>
        </div>
      </div>
      <style>{`
        .latex-preview { font-size: 17px; line-height: 1.7; color: var(--ink); max-width: 100%; overflow-x: auto; padding: 8px 4px; }
        .latex-preview h2 { font-size: 1.35em; font-weight: 800; margin: .2em 0 .6em; }
        .latex-preview h3 { font-size: 1.15em; font-weight: 700; margin: .2em 0 .5em; }
        .latex-source { white-space: pre-wrap !important; overflow-wrap: anywhere; }
        .latex-preview .katex-display { margin: 0.8em 0; }
        @media print { body * { visibility: hidden; } .latex-preview, .latex-preview * { visibility: visible; } .latex-preview { position: absolute; inset: 0; padding: 24px; } }
      `}</style>
    </>
  );
}
