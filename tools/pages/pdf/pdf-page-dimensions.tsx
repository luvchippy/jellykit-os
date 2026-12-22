'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PAPERS: [string, number, number][] = [
  ['A3', 841.89, 1190.55], ['A4', 595.28, 841.89], ['A5', 419.53, 595.28],
  ['Letter', 612, 792], ['Legal', 612, 1008], ['B5', 498.9, 708.66], ['Tabloid', 792, 1224],
];

function paperName(w: number, h: number): string {
  const a = Math.min(w, h);
  const b = Math.max(w, h);
  for (const [name, pw, ph] of PAPERS) {
    if (Math.abs(a - pw) < 3 && Math.abs(b - ph) < 3) return name;
  }
  return '';
}

interface DimRow {
  page: number;
  w: number;
  h: number;
  angle: number;
  paper: string;
  landscape: boolean;
  media: string;
  crop: string;
}

/** PDF Page Size & Orientation: per-page table of exact dimensions, paper name, rotation and boxes. */
export default function PdfPageDimensionsPage({ locale }: PageProps) {
  const tool = useTool('pdf-page-dimensions');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [rows, setRows] = useState<DimRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    if (!file) { setRows([]); setScanning(false); setScanError(''); return; }
    let cancelled = false;
    setRows([]);
    setScanning(true);
    setScanError('');
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const next: DimRow[] = doc.getPages().map((page, index) => {
          const box = page.getSize();
          const angle = ((page.getRotation().angle % 360) + 360) % 360;
          const swap = angle === 90 || angle === 270;
          const ew = swap ? box.height : box.width;
          const eh = swap ? box.width : box.height;
          const mb = page.getMediaBox();
          const cb = page.getCropBox();
          const fmt = (r: { x: number; y: number; width: number; height: number }) => `${r.x.toFixed(0)}, ${r.y.toFixed(0)}, ${r.width.toFixed(0)}×${r.height.toFixed(0)}`;
          return {
            page: index + 1,
            w: box.width,
            h: box.height,
            angle,
            paper: paperName(ew, eh),
            landscape: ew > eh,
            media: fmt(mb),
            crop: fmt(cb),
          };
        });
        if (!cancelled) setRows(next);
      } catch (e) {
        if (!cancelled) { setRows([]); setScanError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setScanning(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-page-dimensions')!, locale);
  const error = tool.error || scanError;
  const busy = tool.busy || scanning;
  const rotated = rows.filter((r) => r.angle !== 0).length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={true} export={false} />
      <ToolStatus tone={error ? 'error' : rows.length ? 'ok' : undefined}>
        {error ? error : busy ? c.running : rows.length ? `${rows.length} ${uiText(locale, '页', 'pages')} · ${rotated} ${uiText(locale, '页带旋转', 'rotated')}` : c.dropHint}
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
            <WsPanel title={title} meta={rows.length ? `${rows.length} ${uiText(locale, '页', 'pages')}` : busy ? c.running : undefined}>
              {rows.length ? (
                <div className="json-table-wrap">
                  <table className="json-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{uiText(locale, '尺寸 (pt)', 'Size (pt)')}</th>
                        <th>{uiText(locale, '尺寸 (mm)', 'Size (mm)')}</th>
                        <th>{uiText(locale, '纸张', 'Paper')}</th>
                        <th>{uiText(locale, '方向', 'Orientation')}</th>
                        <th>{uiText(locale, '旋转', 'Rotation')}</th>
                        <th>MediaBox</th>
                        <th>CropBox</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.page}>
                          <td>{r.page}</td>
                          <td>{r.w.toFixed(1)}×{r.h.toFixed(1)}</td>
                          <td>{(r.w / 72 * 25.4).toFixed(1)}×{(r.h / 72 * 25.4).toFixed(1)}</td>
                          <td>{r.paper || uiText(locale, '自定义', 'Custom')}</td>
                          <td>{r.landscape ? uiText(locale, '横向', 'Landscape') : uiText(locale, '纵向', 'Portrait')}</td>
                          <td>{r.angle}°</td>
                          <td>{r.media}</td>
                          <td>{r.crop}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <WsEmpty icon="file-text" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file} onClick={() => void tool.run()}>
            <Icon name="play" size={14} />{uiText(locale, '重新读取', 'Rescan')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!file} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '页面框', 'Page boxes')}>
          <p className="ws-aside-hint">{uiText(locale, 'MediaBox 是物理页面大小，CropBox 是可见区域（未设置时与 MediaBox 相同）；旋转 90°/270° 会交换显示方向。', 'MediaBox is the physical page, CropBox the visible area (same as MediaBox when unset); 90°/270° rotation swaps the displayed orientation.')}</p>
        </WsSection>
        {tool.result?.text && (
          <WsSection title={uiText(locale, '引擎信息', 'Engine info')}>
            <pre className="tk-pre" style={{ fontSize: 11 }}>{tool.result.text}</pre>
          </WsSection>
        )}
      </WsAside>
    </>
  );
}