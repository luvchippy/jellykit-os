'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOut { name: string; blob: Blob }

/** Add Margins: scales each page down and draws it onto a larger sheet, leaving real white space. */
export default function PdfMarginsPage({ locale }: PageProps) {
  const tool = useTool('pdf-margins', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const margin = Number(tool.opts.margin ?? 36);
  const [localOut, setLocalOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pages, setPages] = useState(0);

  useEffect(() => {
    if (!file) { setLocalOut(null); setBusy(false); setError(''); setPages(0); return; }
    let cancelled = false;
    setLocalOut(null);
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const doc = await PDFDocument.create();
        const m = Math.max(0, Math.min(200, Math.round(margin)));
        const embedded = await doc.embedPages(src.getPages());
        embedded.forEach((embeddedPage, index) => {
          const size = src.getPage(index).getSize();
          const sheet = doc.addPage([size.width + m * 2, size.height + m * 2]);
          sheet.drawPage(embeddedPage, { x: m, y: m, width: size.width, height: size.height });
        });
        const bytes = await doc.save();
        if (!cancelled) {
          setLocalOut({ name: 'margins.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
          setPages(src.getPageCount());
        }
      } catch (e) {
        if (!cancelled) { setLocalOut(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 240);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [file, margin]);

  const outPreview = useMemo(() => (localOut ? new File([localOut.blob], localOut.name, { type: 'application/pdf' }) : null), [localOut]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-margins')!, locale);
  const download = () => { if (localOut) downloadBlob(localOut.blob, localOut.name); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!localOut} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : localOut ? 'ok' : undefined}>
        {error ? error : busy ? c.running : localOut ? `${pages} ${uiText(locale, '页', 'pages')} · ${margin} pt · ${formatBytes(localOut.blob.size)}` : c.dropHint}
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
              meta={localOut ? formatBytes(localOut.blob.size) : busy ? c.running : undefined}
              tools={localOut ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outPreview ? (
                <div className="ws-drop-body">
                  <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '四周留白', 'Margin on each side')} value={`${margin} pt · ${(margin / 72 * 25.4).toFixed(1)} mm`} />
                    <ResultRow label={uiText(locale, '处理页数', 'Pages processed')} value={String(pages)} />
                  </div>
                </div>
              ) : (
                <WsEmpty icon="layers" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Margin')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="margin" />
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            {[18, 36, 72].map((m) => (
              <button key={m} className="ws-mini-btn" type="button" style={margin === m ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => tool.setOpt('margin', m)}>{m} pt</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!localOut} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '不是裁切：页面内容会缩小并居中放到更大的新页面上，四周留出真正的白边，方便装订和批注。', 'Not cropping: each page is scaled down and centred on a larger sheet so real white space surrounds it — ready for binding or notes.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}