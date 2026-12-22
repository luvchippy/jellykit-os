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

interface BookletInfo { pages: number; padded: number; sheets: number; }

export default function PdfBookletPage({ locale }: PageProps) {
  const tool = useTool('pdf-booklet', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [info, setInfo] = useState<BookletInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setOutFile(null); setInfo(null); setBusy(false); setError(''); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const pages = src.getPageCount();
        if (!pages) throw new Error('This PDF has no pages');
        const padded = Math.ceil(pages / 4) * 4;
        const sheets = padded / 4;
        const first = src.getPage(0);
        const { width: pw, height: ph } = first.getSize();
        const out = await PDFDocument.create();
        const embedded = await out.embedPages(src.getPages());
        const cellW = pw;
        const cellH = ph;

        const putPage = (sheet: ReturnType<typeof out.addPage>, pageNo: number, xOffset: number) => {
          if (pageNo < 1 || pageNo > pages) return;
          const source = src.getPage(pageNo - 1);
          const rotation = ((source.getRotation().angle % 360) + 360) % 360;
          let w = source.getWidth();
          let h = source.getHeight();
          if (rotation === 90 || rotation === 270) { const t = w; w = h; h = t; }
          const scale = Math.min(cellW / w, cellH / h);
          const dw = w * scale;
          const dh = h * scale;
          sheet.drawPage(embedded[pageNo - 1], {
            x: xOffset + (cellW - dw) / 2,
            y: (cellH - dh) / 2,
            width: dw,
            height: dh,
          });
        };

        for (let s = 0; s < sheets; s++) {
          const frontLeft = padded - 2 * s;
          const frontRight = 1 + 2 * s;
          const backLeft = 2 + 2 * s;
          const backRight = padded - 1 - 2 * s;
          const front = out.addPage([pw * 2, ph]);
          putPage(front, frontLeft, 0);
          putPage(front, frontRight, pw);
          const back = out.addPage([pw * 2, ph]);
          putPage(back, backLeft, 0);
          putPage(back, backRight, pw);
        }
        const saved = await out.save();
        if (alive) {
          setInfo({ pages, padded, sheets });
          setOutFile({ name: 'booklet.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
        }
      } catch (e) {
        if (alive) { setOutFile(null); setInfo(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 220);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-booklet')!, locale);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : info ? info.pages + ' → ' + info.padded + ' ' + specText(locale, 'Pages') + ' · ' + info.sheets + ' ' + uiText(locale, '张纸（双面）', 'sheets (duplex)') + ' · ' + formatBytes(outFile?.blob.size ?? 0) : c.dropHint}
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
            <WsPanel title={uiText(locale, '小册子拼版', 'Booklet imposition')} meta={info ? info.sheets * 2 + ' ' + uiText(locale, '面', 'sides') : busy ? c.running : undefined} tools={outFile ? (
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
        <WsSection title={uiText(locale, '打印方式', 'Printing')}>
          <p className="ws-aside-hint">{uiText(locale, '双面打印（短边翻转），沿中缝对折即为阅读顺序。页数会补齐到 4 的倍数，空白页留白。', 'Print duplex (flip on short edge) and fold down the middle to get reading order. Pages are padded to a multiple of 4 with blanks.')}</p>
        </WsSection>
        {info && (
          <WsSection title={uiText(locale, '拼版信息', 'Imposition')}>
            <dl className="ws-about">
              <div><dt>{uiText(locale, '原页数', 'Source pages')}</dt><dd>{info.pages}</dd></div>
              <div><dt>{uiText(locale, '补齐页数', 'Padded pages')}</dt><dd>{info.padded}</dd></div>
              <div><dt>{uiText(locale, '纸张数', 'Sheets')}</dt><dd>{info.sheets}</dd></div>
            </dl>
          </WsSection>
        )}
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-booklet</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
