'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOut { name: string; blob: Blob }

const winAnsi = (value: string) => value.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

/** Header & Footer: header/footer text with {name}, {date}, {page}, {total} placeholders, drawn with pdf-lib. */
export default function PdfHeaderFooterPage({ locale }: PageProps) {
  const tool = useTool('pdf-header-footer', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [header, setHeader] = useState('{name}');
  const [footer, setFooter] = useState('{page} / {total}');
  const [showHeader, setShowHeader] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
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
        const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const total = doc.getPageCount();
        const today = new Date().toISOString().slice(0, 10);
        const fill = (tpl: string, page: number) => winAnsi(tpl)
          .replace(/\{name\}/g, winAnsi(file.name))
          .replace(/\{date\}/g, today)
          .replace(/\{page\}/g, String(page))
          .replace(/\{total\}/g, String(total));
        const size = 9;
        doc.getPages().forEach((page, index) => {
          const { width, height } = page.getSize();
          if (showHeader && header.trim()) {
            const label = fill(header, index + 1);
            page.drawText(label, { x: Math.max(24, (width - font.widthOfTextAtSize(label, size)) / 2), y: height - 24, size, font, color: rgb(0.32, 0.32, 0.32) });
          }
          if (showFooter && footer.trim()) {
            const label = fill(footer, index + 1);
            page.drawText(label, { x: Math.max(24, (width - font.widthOfTextAtSize(label, size)) / 2), y: 16, size, font, color: rgb(0.32, 0.32, 0.32) });
          }
        });
        const bytes = await doc.save();
        if (!cancelled) {
          setLocalOut({ name: file.name.replace(/\.pdf$/i, '') + '-header-footer.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
          setPages(total);
        }
      } catch (e) {
        if (!cancelled) { setLocalOut(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 240);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [file, header, footer, showHeader, showFooter]);

  const outPreview = useMemo(() => (localOut ? new File([localOut.blob], localOut.name, { type: 'application/pdf' }) : null), [localOut]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-header-footer')!, locale);
  const download = () => { if (localOut) downloadBlob(localOut.blob, localOut.name); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!localOut} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : localOut ? 'ok' : undefined}>
        {error ? error : busy ? c.running : localOut ? `${pages} ${uiText(locale, '页', 'pages')} · ${formatBytes(localOut.blob.size)}` : c.dropHint}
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
                    <ResultRow label={uiText(locale, '页眉文字', 'Header text')} value={showHeader && header.trim() ? header : '—'} mono={false} />
                    <ResultRow label={uiText(locale, '页脚文字', 'Footer text')} value={showFooter && footer.trim() ? footer : '—'} mono={false} />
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
        <WsSection title={uiText(locale, '页眉', 'Header')}>
          <WsSwitch checked={showHeader} onChange={setShowHeader} label={uiText(locale, '显示页眉', 'Show header')} />
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '页眉文字', 'Header text')}</span>
            <input className="ws-input" type="text" value={header} disabled={!showHeader} onChange={(e) => setHeader(e.target.value)} />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '页脚', 'Footer')}>
          <WsSwitch checked={showFooter} onChange={setShowFooter} label={uiText(locale, '显示页脚', 'Show footer')} />
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '页脚文字', 'Footer text')}</span>
            <input className="ws-input" type="text" value={footer} disabled={!showFooter} onChange={(e) => setFooter(e.target.value)} />
          </label>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!localOut} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '占位符', 'Placeholders')}>
          <p className="ws-aside-hint">{uiText(locale, '可用 {name} 文件名、{date} 当天日期、{page} 当前页、{total} 总页数。非拉丁字符会以 ? 代替。', 'Available: {name} file name, {date} today, {page} current page, {total} total pages. Non-Latin characters are replaced with ?.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}