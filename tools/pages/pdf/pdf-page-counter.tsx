'use client';

import { useEffect, useState } from 'react';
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
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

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

interface SizeRow { label: string; count: number }
interface Stats { pages: number; portrait: number; landscape: number; rotated: number; sizes: SizeRow[] }

/** PDF Page Counter: count pages, portrait/landscape and a paper-size breakdown, next to the preview. */
export default function PdfPageCounterPage({ locale }: PageProps) {
  const tool = useTool('pdf-page-counter');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [stats, setStats] = useState<Stats | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');

  useEffect(() => {
    if (!file) { setStats(null); setScanning(false); setScanError(''); return; }
    let cancelled = false;
    setStats(null);
    setScanning(true);
    setScanError('');
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        let portrait = 0;
        let landscape = 0;
        let rotated = 0;
        const sizeMap = new Map<string, number>();
        for (const page of doc.getPages()) {
          const box = page.getSize();
          const angle = ((page.getRotation().angle % 360) + 360) % 360;
          if (angle !== 0) rotated += 1;
          const swap = angle === 90 || angle === 270;
          const w = swap ? box.height : box.width;
          const h = swap ? box.width : box.height;
          if (w > h) landscape += 1; else portrait += 1;
          const paper = paperName(w, h);
          const mm = `${(w / 72 * 25.4).toFixed(0)}×${(h / 72 * 25.4).toFixed(0)} mm`;
          const label = paper ? `${paper} (${mm})` : `${uiText(locale, '自定义', 'Custom')} (${mm})`;
          sizeMap.set(label, (sizeMap.get(label) ?? 0) + 1);
        }
        if (!cancelled) {
          setStats({
            pages: doc.getPageCount(),
            portrait,
            landscape,
            rotated,
            sizes: [...sizeMap.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
          });
        }
      } catch (e) {
        if (!cancelled) { setStats(null); setScanError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setScanning(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file, locale]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-page-counter')!, locale);
  const error = tool.error || scanError;
  const busy = tool.busy || scanning;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={true} export={false} />
      <ToolStatus tone={error ? 'error' : stats ? 'ok' : undefined}>
        {error ? error : busy ? c.running : stats ? `${stats.pages} ${uiText(locale, '页', 'pages')} · ${stats.portrait} ${uiText(locale, '纵向', 'portrait')} · ${stats.landscape} ${uiText(locale, '横向', 'landscape')}` : c.dropHint}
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
            <WsPanel title={title} meta={stats ? `${stats.pages} ${uiText(locale, '页', 'pages')}` : busy ? c.running : undefined}>
              {stats ? (
                <div className="ws-drop-body">
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{uiText(locale, '总页数', 'Total pages')}</span><strong>{stats.pages}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '纸张种类', 'Paper sizes')}</span><strong>{stats.sizes.length}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '纵向', 'Portrait')}</span><strong>{stats.portrait}</strong><small>{uiText(locale, '高大于宽', 'taller than wide')}</small></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '横向', 'Landscape')}</span><strong>{stats.landscape}</strong><small>{uiText(locale, '宽大于高', 'wider than tall')}</small></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '带旋转', 'Rotated')}</span><strong>{stats.rotated}</strong><small>{uiText(locale, '页面 /Rotate 非 0', '/Rotate not 0')}</small></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{formatBytes(file.size)}</strong></div>
                  </div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    {stats.sizes.map((row) => <ResultRow key={row.label} label={row.label} value={`${row.count} ${uiText(locale, '页', 'pages')}`} />)}
                  </div>
                  {tool.result?.text && (
                    <details>
                      <summary className="ws-aside-hint">{uiText(locale, '引擎信息', 'Engine info')}</summary>
                      <pre className="tk-pre">{tool.result.text}</pre>
                    </details>
                  )}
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
            <Icon name="play" size={14} />{uiText(locale, '重新统计', 'Recount')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!file} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={specText(locale, 'Pages')}>
          <p className="ws-aside-hint">{uiText(locale, '统计每一页的纸张名称、方向与旋转；A4 为 210×297 mm。', 'Counts paper name, orientation and rotation for every page; A4 is 210×297 mm.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}