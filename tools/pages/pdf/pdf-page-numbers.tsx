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

type NumFormat = 'plain' | 'slash' | 'of';
type NumPosition = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left';
interface LocalOut { name: string; blob: Blob }

const POSITIONS: NumPosition[] = ['bottom-center', 'bottom-right', 'bottom-left', 'top-center', 'top-right', 'top-left'];

/** Add Page Numbers: format + position controls layered over the spec start number, rendered with pdf-lib. */
export default function PdfPageNumbersPage({ locale }: PageProps) {
  const tool = useTool('pdf-page-numbers');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const start = Number(tool.opts.start ?? 1);
  const [format, setFormat] = useState<NumFormat>('plain');
  const [position, setPosition] = useState<NumPosition>('bottom-center');
  const [localOut, setLocalOut] = useState<LocalOut | null>(null);
  const [localBusy, setLocalBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const [pages, setPages] = useState(0);

  useEffect(() => {
    if (!file) { setLocalOut(null); setLocalBusy(false); setLocalError(''); setPages(0); return; }
    let cancelled = false;
    setLocalOut(null);
    setLocalBusy(true);
    setLocalError('');
    const timer = window.setTimeout(async () => {
      try {
        const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const total = doc.getPageCount();
        const size = 10;
        const margin = 26;
        doc.getPages().forEach((page, index) => {
          const n = start + index;
          const label = format === 'slash' ? `${n} / ${total}` : format === 'of' ? uiText(locale, `第 ${n} 页 / 共 ${total} 页`, `Page ${n} of ${total}`) : String(n);
          const { width, height } = page.getSize();
          const textWidth = font.widthOfTextAtSize(label, size);
          const x = position.endsWith('left') ? margin : position.endsWith('right') ? width - margin - textWidth : (width - textWidth) / 2;
          const y = position.startsWith('top') ? height - margin - size : 18;
          page.drawText(label, { x, y, size, font, color: rgb(0.25, 0.25, 0.25) });
        });
        const bytes = await doc.save();
        if (!cancelled) {
          setLocalOut({ name: 'numbered.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
          setPages(total);
        }
      } catch (e) {
        if (!cancelled) { setLocalOut(null); setLocalError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setLocalBusy(false);
      }
    }, 240);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [file, start, format, position, locale]);

  const outFile = localOut ?? tool.result?.files?.[0] ?? null;
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-page-numbers')!, locale);
  const busy = localBusy || tool.busy;
  const error = localError || tool.error;
  const download = () => { if (outFile) downloadBlob(outFile.blob, outFile.name); };
  const posLabel = (p: NumPosition) => ({
    'bottom-center': uiText(locale, '底部居中', 'Bottom center'),
    'bottom-right': uiText(locale, '右下角', 'Bottom right'),
    'bottom-left': uiText(locale, '左下角', 'Bottom left'),
    'top-center': uiText(locale, '顶部居中', 'Top center'),
    'top-right': uiText(locale, '右上角', 'Top right'),
    'top-left': uiText(locale, '左上角', 'Top left'),
  } as Record<NumPosition, string>)[p];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outFile ? `${pages} ${uiText(locale, '页', 'pages')} · ${format === 'plain' ? '1, 2, 3…' : format === 'slash' ? '1 / N' : 'Page 1 of N'} · ${position}` : c.dropHint}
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
              meta={outFile ? formatBytes(outFile.blob.size) : busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outPreview ? (
                <div className="ws-drop-body">
                  <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={specText(locale, 'Start at')} value={String(start)} />
                    <ResultRow label={uiText(locale, '编号格式', 'Number format')} value={format === 'plain' ? uiText(locale, '纯数字 1, 2, 3', 'Plain 1, 2, 3') : format === 'slash' ? '1 / N' : uiText(locale, '第 1 页 / 共 N 页', 'Page 1 of N')} />
                    <ResultRow label={specText(locale, 'Position')} value={posLabel(position)} />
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
        <WsSection title={specText(locale, 'Start at')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="start" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '编号格式', 'Number format')}>
          <div style={{ display: 'grid', gap: 6 }}>
            {(['plain', 'slash', 'of'] as NumFormat[]).map((f) => (
              <button key={f} className="btn ws-btn-full" type="button" style={format === f ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => setFormat(f)}>
                {f === 'plain' ? uiText(locale, '纯数字（1）', 'Plain (1)') : f === 'slash' ? '1 / N' : uiText(locale, '第 1 页，共 N 页', 'Page 1 of N')}
              </button>
            ))}
          </div>
        </WsSection>
        <WsSection title={specText(locale, 'Position')}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {POSITIONS.map((p) => (
              <button key={p} className="ws-mini-btn" type="button" style={position === p ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => setPosition(p)}>{posLabel(p)}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '页码直接画在每一页上，支持自定义起始编号、格式与六个位置。', 'Numbers are drawn onto every page, with custom start value, format and six positions.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}