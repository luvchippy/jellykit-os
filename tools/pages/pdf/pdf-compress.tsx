'use client';

import { useEffect, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { OutFile } from '@/lib/runner/types';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

export default function PdfCompressPage({ locale }: PageProps) {
  const tool = useTool('pdf-compress', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [mode, setMode] = useState<'lossless' | 'rasterize'>('lossless');
  const [quality, setQuality] = useState(70);
  const [scale, setScale] = useState(1.5);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setOutFile(null); setBusy(false); setError(''); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        let saved: Uint8Array;
        if (mode === 'lossless') {
          const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
          saved = await doc.save({ useObjectStreams: true });
        } else {
          const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
          pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
          const src = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
          const out = await PDFDocument.create();
          for (let i = 1; i <= src.numPages; i++) {
            const page = await src.getPage(i);
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas is not available');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode page ' + i))), 'image/jpeg', Math.max(0.2, Math.min(1, quality / 100)));
            });
            const img = await out.embedJpg(await blob.arrayBuffer());
            const sheet = out.addPage([base.width, base.height]);
            sheet.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
          }
          (src as any).destroy?.();
          saved = await out.save({ useObjectStreams: true });
        }
        if (alive) setOutFile({ name: 'compressed.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
      } catch (e) {
        if (alive) { setOutFile(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 200);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, mode, quality, scale]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-compress')!, locale);
  const savedPct = file && outFile ? Math.round((1 - outFile.blob.size / file.size) * 100) : 0;
  const grew = Boolean(file && outFile && outFile.blob.size >= file.size);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : grew ? 'warn' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outFile && file ? formatBytes(file.size) + ' → ' + formatBytes(outFile.blob.size) + ' (' + (grew ? '+' + Math.abs(savedPct) + '%' : '-' + savedPct + '%') + ')' : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={c.input}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : busy ? c.running : undefined} tools={outFile ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(outFile.blob, outFile.name)}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}>
              {outPreview ? (
                <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
              ) : (
                <WsEmpty icon="file-text" title={busy ? c.running : c.emptyResultTitle} body={error || c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '压缩方式', 'Compression')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Mode')}</span>
              <select className="ws-select" value={mode} onChange={(e) => setMode(e.target.value === 'rasterize' ? 'rasterize' : 'lossless')}>
                <option value="lossless">{uiText(locale, '结构优化（无损）', 'Structure (lossless)')}</option>
                <option value="rasterize">{uiText(locale, '栅格化为 JPEG', 'Rasterise to JPEG')}</option>
              </select>
            </label>
            {mode === 'rasterize' && (
              <>
                <label className="ws-field">
                  <span className="ws-field-label">{specText(locale, 'Quality')}<b>{quality}</b></span>
                  <input className="ws-range" type="range" min={25} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
                </label>
                <label className="ws-field">
                  <span className="ws-field-label">{uiText(locale, '渲染倍率', 'Render scale')}</span>
                  <select className="ws-select" value={String(scale)} onChange={(e) => setScale(Number(e.target.value))}>
                    <option value="1">1×</option>
                    <option value="1.5">1.5×</option>
                    <option value="2">2×</option>
                  </select>
                </label>
              </>
            )}
          </div>
          <p className="ws-aside-hint">
            {mode === 'lossless'
              ? uiText(locale, '只压缩对象结构，文字保持可选中；对图片型 PDF 效果有限。', 'Compresses object structure only; text stays selectable and gains are limited on image-heavy PDFs.')
              : uiText(locale, '把每页重新渲染成 JPEG 再打包，通常能明显减小体积，但文字会变成图片、不可搜索。', 'Each page is re-rendered as JPEG and repacked. Savings are usually large, but text becomes non-searchable images.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-compress</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
