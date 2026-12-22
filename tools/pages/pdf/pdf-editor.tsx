'use client';

import { useEffect, useMemo, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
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
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface PageItem { id: string; index: number; rotation: number; deleted: boolean; }

export default function PdfEditorPage({ locale }: PageProps) {
  const tool = useTool('pdf-editor', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [sourceBytes, setSourceBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [overlayText, setOverlayText] = useState('CONFIDENTIAL');
  const [textSize, setTextSize] = useState(28);
  const [textOpacity, setTextOpacity] = useState(35);
  const [redact, setRedact] = useState(false);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setSourceBytes(null); setPageCount(0); setPages([]); setOutFile(null); setError(''); setBusy(false); return; }
    let alive = true;
    setBusy(true);
    setError('');
    setOutFile(null);
    (async () => {
      try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (!alive) return;
        const n = doc.getPageCount();
        setSourceBytes(bytes);
        setPageCount(n);
        setPages(Array.from({ length: n }, (_, i) => ({ id: 'p-' + i, index: i, rotation: 0, deleted: false })));
      } catch (e) {
        if (alive) { setError(e instanceof Error ? e.message : String(e)); setSourceBytes(null); setPageCount(0); setPages([]); }
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (!sourceBytes) { setOutFile(null); return; }
    const kept = pages.filter((p) => !p.deleted);
    if (!kept.length) { setOutFile(null); setError(uiText(locale, '至少保留一页', 'Keep at least one page')); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const src = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, kept.map((p) => p.index));
        let font = null;
        const label = overlayText.trim();
        if (label) {
          try { font = await out.embedFont(StandardFonts.HelveticaBold); } catch { font = null; }
        }
        copied.forEach((page, i) => {
          const current = page.getRotation().angle;
          page.setRotation(degrees(((current + kept[i].rotation) % 360 + 360) % 360));
          const { width, height } = page.getSize();
          if (font && label) {
            const size = Math.max(6, Math.min(160, textSize));
            const tw = font.widthOfTextAtSize(label, size);
            page.drawText(label, { x: Math.max(6, (width - tw) / 2), y: height / 2, size, font, color: rgb(0.12, 0.12, 0.14), opacity: Math.max(0.05, Math.min(1, textOpacity / 100)) });
          }
          if (redact) page.drawRectangle({ x: 0, y: 0, width, height: Math.max(12, height * 0.08), color: rgb(0, 0, 0), opacity: 1 });
          out.addPage(page);
        });
        const saved = await out.save();
        if (alive) setOutFile({ name: 'edited.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
      } catch (e) {
        if (alive) { setOutFile(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 250);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [sourceBytes, pages, overlayText, textSize, textOpacity, redact, locale]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-editor')!, locale);
  const kept = pages.filter((p) => !p.deleted);
  const keptCount = kept.length;

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => { const next = [...prev]; [next[index], next[target]] = [next[target], next[index]]; return next; });
  };
  const rotate = (index: number) => setPages((prev) => prev.map((p, i) => (i === index ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
  const toggle = (index: number) => setPages((prev) => prev.map((p, i) => (i === index ? { ...p, deleted: !p.deleted } : p)));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outFile ? keptCount + ' / ' + pageCount + ' ' + specText(locale, 'Pages') + ' · ' + formatBytes(outFile.blob.size) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, 'PDF 文档与页面', 'PDF & pages')}
            meta={file ? pageCount + ' ' + specText(locale, 'Pages') : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setPages([]); setSourceBytes(null); setPageCount(0); setOutFile(null); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.clear(); setPages([]); setSourceBytes(null); setPageCount(0); setOutFile(null); tool.setFiles([picked[0]]); } }} />
              {file && (
                <>
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{file.name}</span>
                    <small>{formatBytes(file.size)}</small>
                  </div>
                  <div className="ws-filelist">
                    {pages.map((p, i) => (
                      <div className="ws-file-row" key={p.id} style={p.deleted ? { opacity: 0.5 } : undefined}>
                        <span className="ws-file-name">
                          <b className="ws-file-index">{p.index + 1}</b>
                          <Icon name="file-text" size={14} />
                          #{p.index + 1}{p.rotation ? ' · ' + p.rotation + '°' : ''}
                        </span>
                        <span className="ws-file-actions">
                          <button className="ws-mini-btn" type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={uiText(locale, '上移', 'Move up')}>↑</button>
                          <button className="ws-mini-btn" type="button" disabled={i === pages.length - 1} onClick={() => move(i, 1)} aria-label={uiText(locale, '下移', 'Move down')}>↓</button>
                          <button className="ws-mini-btn" type="button" disabled={p.deleted} onClick={() => rotate(i)} aria-label={uiText(locale, '旋转 90°', 'Rotate 90°')}>↻</button>
                          <button className="ws-mini-btn" type="button" onClick={() => toggle(i)}>{p.deleted ? uiText(locale, '恢复', 'Restore') : c.remove}</button>
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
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
        <WsSection title={uiText(locale, '文字与遮盖', 'Text & redaction')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Text')}</span>
              <input className="ws-input" type="text" value={overlayText} placeholder="CONFIDENTIAL" onChange={(e) => setOverlayText(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Font size')}</span>
              <input className="ws-input" type="number" min={6} max={160} value={textSize} onChange={(e) => setTextSize(Math.max(6, Math.min(160, Number(e.target.value) || 28)))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Opacity %')}<b>{textOpacity}</b></span>
              <input className="ws-range" type="range" min={5} max={100} value={textOpacity} onChange={(e) => setTextOpacity(Number(e.target.value))} />
            </label>
            <WsSwitch checked={redact} onChange={setRedact} label={uiText(locale, '在页面底部加黑色遮盖条', 'Black redaction band at page bottom')} />
          </div>
          <p className="ws-aside-hint">{uiText(locale, '文字叠在每页中间，只支持拉丁字符（内置字体限制）；页面可用 ↑ ↓ 调序、↻ 旋转 90°、移除或恢复。', 'Text is stamped across the middle of each page and supports Latin characters only (built-in font limit). Reorder with ↑ ↓, rotate 90° with ↻, remove or restore pages.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!file} onClick={() => { tool.clear(); setPages([]); setSourceBytes(null); setPageCount(0); setOutFile(null); }}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-editor</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
