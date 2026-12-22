'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'A4', w: 595, h: 842 },
  { label: 'Letter', w: 612, h: 792 },
  { label: 'A3', w: 842, h: 1191 },
  { label: 'A5', w: 420, h: 595 },
  { label: 'Legal', w: 612, h: 1008 },
];

/** Resize PDF pages: paper preset buttons update the spec width/height, result is previewed live. */
export default function PdfResizePage({ locale }: PageProps) {
  const tool = useTool('pdf-resize');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  const width = Number(tool.opts.width ?? 595);
  const height = Number(tool.opts.height ?? 842);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-resize')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : outFile ? `${width}×${height} pt · ${outFile.name} · ${formatBytes(outFile.blob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outPreview ? (
                <div className="ws-drop-body">
                  <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{specText(locale, 'Width')}</span><strong>{width} pt</strong><small>{(width / 72 * 25.4).toFixed(1)} mm</small></div>
                    <div className="tk-result-tile"><span>{specText(locale, 'Height')}</span><strong>{height} pt</strong><small>{(height / 72 * 25.4).toFixed(1)} mm</small></div>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="layers" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '纸张预设', 'Paper presets')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {PRESETS.map((p) => {
              const active = width === p.w && height === p.h;
              return (
                <button
                  key={p.label}
                  className="ws-mini-btn"
                  type="button"
                  style={active ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}
                  onClick={() => { tool.setOpt('width', p.w); tool.setOpt('height', p.h); }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </WsSection>
        <WsSection title={c.options}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="height" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || tool.busy} onClick={() => void tool.run()}>
            <Icon name="layers" size={14} />{tool.busy ? c.running : uiText(locale, '调整页面', 'Resize pages')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '按比例缩放每一页，使其落在你设定的尺寸内；A4 为 595×842 pt。', 'Scales every page proportionally so it fits the size you set; A4 is 595×842 pt.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}