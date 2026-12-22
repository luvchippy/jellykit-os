'use client';

import { useEffect, useMemo, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseRanges(expr: string, total: number): number[] {
  if (!expr.trim()) return Array.from({ length: total }, (_, i) => i);
  const pages = new Set<number>();
  for (const chunk of expr.split(',')) {
    const part = chunk.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((v) => parseInt(v, 10));
      const start = Number.isFinite(a) ? a : 1;
      const end = Number.isFinite(b) ? b : total;
      for (let i = start; i <= Math.min(end, total); i++) pages.add(i - 1);
    } else {
      const n = parseInt(part, 10);
      if (Number.isFinite(n) && n >= 1 && n <= total) pages.add(n - 1);
    }
  }
  return [...pages].sort((x, y) => x - y);
}

export default function PdfBatesPage({ locale }: PageProps) {
  const tool = useTool('pdf-bates', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const start = Number(tool.opts.start ?? 1) || 1;
  const [prefix, setPrefix] = useState('ACME-');
  const [digits, setDigits] = useState(6);
  const [pos, setPos] = useState('bottom-right');
  const [pagesExpr, setPagesExpr] = useState('');
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stamped, setStamped] = useState(0);

  useEffect(() => {
    if (!file) { setOutFile(null); setBusy(false); setError(''); setStamped(0); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const picks = parseRanges(pagesExpr, doc.getPageCount());
        const pad = Math.max(1, Math.min(12, Math.floor(digits) || 6));
        let counter = 0;
        doc.getPages().forEach((page, index) => {
          if (!picks.includes(index)) return;
          const label = prefix + String(start + counter).padStart(pad, '0');
          counter += 1;
          const { width, height } = page.getSize();
          const tw = font.widthOfTextAtSize(label, 9);
          const margin = 22;
          let x = width - margin - tw;
          let y = margin;
          if (pos === 'bottom-center') { x = (width - tw) / 2; y = margin; }
          else if (pos === 'top-right') { x = width - margin - tw; y = height - margin - 9; }
          page.drawText(label, { x, y, size: 9, font, color: rgb(0.1, 0.1, 0.1) });
        });
        const saved = await doc.save();
        if (alive) {
          setStamped(counter);
          setOutFile({ name: 'bates.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
        }
      } catch (e) {
        if (alive) { setOutFile(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, start, prefix, digits, pos, pagesExpr]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-bates')!, locale);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outFile ? outFile.name + ' · ' + stamped + ' ' + specText(locale, 'Pages') + ' · ' + formatBytes(outFile.blob.size) : c.dropHint}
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
        <WsSection title={uiText(locale, '编号设置', 'Numbering')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '前缀', 'Prefix')}</span>
              <input className="ws-input" type="text" value={prefix} placeholder="ACME-" onChange={(e) => setPrefix(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="start" />
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Digits')}</span>
              <input className="ws-input" type="number" min={1} max={12} value={digits} onChange={(e) => setDigits(Number(e.target.value) || 6)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Position')}</span>
              <select className="ws-select" value={pos} onChange={(e) => setPos(e.target.value)}>
                <option value="bottom-right">{specText(locale, 'Bottom right')}</option>
                <option value="bottom-center">{specText(locale, 'Bottom')} · {specText(locale, 'Center')}</option>
                <option value="top-right">{specText(locale, 'Top right')}</option>
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '页码范围', 'Page range')}</span>
              <input className="ws-input" type="text" value={pagesExpr} placeholder="1-3, 5" onChange={(e) => setPagesExpr(e.target.value)} />
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '示例：', 'Example: ')}{prefix}{String(start).padStart(Math.max(1, Math.min(12, digits)), '0')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-bates</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
