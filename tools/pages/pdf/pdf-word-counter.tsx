'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface StatLine { label: string; value: string }

/** PDF Word Counter: pick a PDF, see totals and a per-page breakdown. */
export default function PdfWordCounterPage({ locale }: PageProps) {
  const tool = useTool('pdf-word-counter');
  const c = wsCopy(locale);
  const file = tool.files[0];
  useEffect(() => () => undefined, []);
  const parsed = useMemo(() => {
    const lines = (tool.result?.text ?? '').split('\n').filter((line) => line.trim());
    const stats: StatLine[] = [];
    const pages: { page: number; words: number; chars: number }[] = [];
    for (const line of lines) {
      const m = line.match(/^\s*(\d+):\s*(\d+)\s+words,\s*(\d+)\s+chars/);
      if (m) { pages.push({ page: Number(m[1]), words: Number(m[2]), chars: Number(m[3]) }); continue; }
      const pair = line.match(/^([^:]+):\s*(.+)$/);
      if (pair) stats.push({ label: pair[1].trim(), value: pair[2].trim() });
    }
    return { stats, pages };
  }, [tool.result]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={hasFile} export={hasFile} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : hasFile ? (tool.busy ? c.running : `${file!.name} · ${formatBytes(file!.size)}`) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title="PDF"
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept="application/pdf"
                label={hasFile ? uiText(locale, '更换 PDF', 'Replace PDF') : c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {hasFile && <PdfPreview file={file!} />}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={c.result} meta={parsed.stats.length ? `${parsed.stats.length} ${uiText(locale, '项指标', 'metrics')}` : undefined}>
              {tool.result?.text ? (
                <div className="ws-result-scroll">
                  {parsed.stats.length > 0 && (
                    <div className="tk-result-grid" style={{ marginBottom: 14 }}>
                      {parsed.stats.map((s) => (
                        <div className="tk-result-tile" key={s.label}>
                          <span>{s.label}</span>
                          <strong>{s.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {parsed.pages.length > 0 && (
                    <div className="tk-card">
                      <header className="ws-panel-head"><h2 className="label ws-panel-title">{uiText(locale, '每页统计', 'Per page')}</h2><span className="ws-panel-meta">{parsed.pages.length} {uiText(locale, '页', 'pages')}</span></header>
                      <div className="tk-scroll">
                        {parsed.pages.map((p) => (
                          <div className="tk-result-row" key={p.page}>
                            <span>{uiText(locale, '第', 'Page')} {p.page}</span>
                            <strong>{p.words} {uiText(locale, '词', 'words')} · {p.chars} {uiText(locale, '字符', 'chars')}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <pre className="tk-pre" style={{ marginTop: 14 }}>{tool.result.text}</pre>
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}
