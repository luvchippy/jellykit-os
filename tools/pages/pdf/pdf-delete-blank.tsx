'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

export default function PdfDeleteBlankPage({ locale }: PageProps) {
  const tool = useTool('pdf-delete-blank', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  const [detecting, setDetecting] = useState(false);
  const [note, setNote] = useState('');
  const expr = String(tool.opts.pages ?? '').trim();

  const detect = async () => {
    if (!file) return;
    setDetecting(true);
    setNote('');
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const blanks: number[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(1, 420 / Math.max(base.width, base.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Canvas is not available');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let ink = 0;
        for (let p = 0; p < data.length; p += 4) {
          const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
          if (lum < 240) ink += 1;
        }
        if (ink / (data.length / 4) < 0.002) blanks.push(i);
      }
      (doc as any).destroy?.();
      if (blanks.length) {
        tool.setOpt('pages', blanks.join(','));
        setNote(uiText(locale, '检测到空白页：', 'Blank pages found: ') + blanks.join(', '));
      } else {
        setNote(uiText(locale, '未检测到空白页', 'No blank pages detected'));
      }
    } catch (e) {
      setNote(e instanceof Error ? e.message : String(e));
    } finally {
      setDetecting(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-delete-blank')!, locale);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!file || !expr || tool.busy} onClick={() => { setNote(''); void tool.run(); }}>
          <Icon name="check" size={14} />{tool.busy ? c.running : c.apply}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : note || (outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : uiText(locale, '输入要删除的页码范围，例如 2-4, 9', 'Enter page ranges to remove, e.g. 2-4, 9'))}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={c.input}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setNote(''); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.clear(); tool.setFiles([picked[0]]); setNote(''); } }} />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined} tools={outFile ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}>
              {outPreview ? (
                <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={tool.error || uiText(locale, '填写或检测出页码范围后点击应用。', 'Enter or detect page ranges, then apply.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '要删除的页面', 'Pages to remove')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="pages" hint={uiText(locale, '例如 2-4, 9（留空不会删除页面）', 'e.g. 2-4, 9 (empty removes nothing)')} />
          </div>
          <button className="btn ws-btn-full" type="button" disabled={!file || detecting} onClick={() => void detect()}>
            <Icon name="search" size={14} />{detecting ? c.running : uiText(locale, '自动检测空白页', 'Detect blank pages')}
          </button>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || !expr || tool.busy} onClick={() => { setNote(''); void tool.run(); }}>
            <Icon name="check" size={14} />{tool.busy ? c.running : c.apply}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-delete-blank</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
