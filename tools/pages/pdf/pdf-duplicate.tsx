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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseRanges(expr: string, total: number): number[] {
  if (!expr.trim()) return [];
  const pages = new Set<number>();
  for (const chunk of expr.split(',')) {
    const part = chunk.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((v) => parseInt(v, 10));
      const start = Number.isFinite(a) ? a : 1;
      const end = Number.isFinite(b) ? b : total;
      for (let i = start; i <= Math.min(end, total); i++) if (i >= 1) pages.add(i - 1);
    } else {
      const n = parseInt(part, 10);
      if (Number.isFinite(n) && n >= 1 && n <= total) pages.add(n - 1);
    }
  }
  return [...pages].sort((x, y) => x - y);
}

export default function PdfDuplicatePage({ locale }: PageProps) {
  const tool = useTool('pdf-duplicate', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const expr = String(tool.opts.pages ?? '1').trim() || '1';
  const [copies, setCopies] = useState(1);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [counts, setCounts] = useState<{ before: number; after: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setOutFile(null); setCounts(null); setBusy(false); setError(''); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const total = src.getPageCount();
        const picks = new Set(parseRanges(expr, total));
        if (!picks.size) throw new Error('No valid pages match: ' + expr);
        const extra = Math.max(0, Math.min(20, Math.floor(copies) || 0));
        const out = await PDFDocument.create();
        let after = 0;
        for (let i = 0; i < total; i++) {
          const repeat = picks.has(i + 1 - 1) ? 1 + extra : 1;
          for (let k = 0; k < repeat; k++) {
            const copied = await out.copyPages(src, [i]);
            copied.forEach((p) => out.addPage(p));
            after += 1;
          }
        }
        const saved = await out.save();
        if (alive) {
          setCounts({ before: total, after });
          setOutFile({ name: 'duplicated.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
        }
      } catch (e) {
        if (alive) { setOutFile(null); setCounts(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 200);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, expr, copies]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-duplicate')!, locale);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : counts ? counts.before + ' → ' + counts.after + ' ' + specText(locale, 'Pages') + ' · ' + formatBytes(outFile?.blob.size ?? 0) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={c.input}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOutFile(null); setCounts(null); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.clear(); tool.setFiles([picked[0]]); } }} />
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
        <WsSection title={uiText(locale, '复制设置', 'Duplicate')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="pages" hint={uiText(locale, '例如 2, 4-5', 'e.g. 2, 4-5')} />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '额外复制份数', 'Extra copies')}</span>
              <input className="ws-input" type="number" min={1} max={20} value={copies} onChange={(e) => setCopies(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '每个选中页面会紧跟着插入指定数量的副本，其余页面顺序不变。', 'Each selected page is followed by the chosen number of copies; other pages keep their order.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-duplicate</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
