'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF Color Space Inspector: scan image XObjects and annotations without modifying the PDF. */
export default function PdfColorSpacePage({ locale }: PageProps) {
  const tool = useTool('pdf-color-space');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const parsed = useMemo(() => {
    const lines = (tool.result?.text ?? '').split('\n').filter((line) => line.trim());
    let section = '';
    const spaces: { name: string; count: number }[] = [];
    const annotations: { name: string; count: number }[] = [];
    let images = 0, pages = 0, annotTotal = 0;
    for (const line of lines) {
      const m = line.trim().match(/^(.+):\s*(\d+)$/);
      if (line.endsWith(':')) { section = line.trim().slice(0, -1); continue; }
      if (!m) continue;
      if (section === 'Image colour spaces') spaces.push({ name: m[1], count: Number(m[2]) });
      else if (section === 'Annotations') annotations.push({ name: m[1], count: Number(m[2]) });
      else if (m[1] === 'Pages') pages = Number(m[2]);
      else if (m[1] === 'Images') images = Number(m[2]);
    }
    annotTotal = annotations.reduce((sum, a) => sum + a.count, 0);
    return { spaces, annotations, images, pages, annotTotal };
  }, [tool.result]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const totalSpaces = parsed.spaces.reduce((sum, s) => sum + s.count, 0);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={hasFile} export={false} />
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
            <WsPanel title={c.result}>
              {tool.result?.text ? (
                <div className="ws-result-scroll">
                  <div className="tk-result-grid" style={{ marginBottom: 14 }}>
                    <div className="tk-result-tile"><span>{uiText(locale, '页数', 'Pages')}</span><strong>{parsed.pages}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '图片对象', 'Images')}</span><strong>{parsed.images}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '批注', 'Annotations')}</span><strong>{parsed.annotTotal}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '色彩空间种类', 'Colour spaces')}</span><strong>{parsed.spaces.length}</strong></div>
                  </div>
                  <div className="tk-card" style={{ marginBottom: 14 }}>
                    <header className="ws-panel-head"><h2 className="label ws-panel-title">{uiText(locale, '图片色彩空间', 'Image colour spaces')}</h2></header>
                    <div>
                      {parsed.spaces.length ? parsed.spaces.map((s) => (
                        <div className="tk-result-row" key={s.name}>
                          <span>{s.name}</span>
                          <strong>{s.count} · {totalSpaces ? Math.round((s.count / totalSpaces) * 100) : 0}%</strong>
                        </div>
                      )) : <div className="tk-empty-hint">{uiText(locale, '没有图片对象', 'No image objects')}</div>}
                    </div>
                  </div>
                  <div className="tk-card">
                    <header className="ws-panel-head"><h2 className="label ws-panel-title">{uiText(locale, '批注类型', 'Annotation types')}</h2></header>
                    <div>
                      {parsed.annotations.length ? parsed.annotations.map((a) => (
                        <div className="tk-result-row" key={a.name}><span>/{a.name}</span><strong>{a.count}</strong></div>
                      )) : <div className="tk-empty-hint">{uiText(locale, '没有批注', 'No annotations')}</div>}
                    </div>
                  </div>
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
