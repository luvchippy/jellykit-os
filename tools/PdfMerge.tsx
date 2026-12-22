'use client';

import { useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';

export function PdfMerge({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; size: number; pages: number } | null>(null);
  const [error, setError] = useState('');

  const move = (index: number, dir: -1 | 1) => {
    const next = [...files];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setFiles(next);
    setResult(null);
  };

  const merge = async () => {
    setBusy(true); setError('');
    try {
      const out = await PDFDocument.create();
      let pages = 0;
      for (const file of files) {
        const doc = await PDFDocument.load(await file.arrayBuffer());
        const copied = await out.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => { out.addPage(p); pages++; });
      }
      const bytes = await out.save();
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })), size: bytes.length, pages });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = 'merged.pdf';
    a.click();
  };

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={files.length < 2 || busy} onClick={merge}>{busy ? c.running : c.apply}</button>
        <button className="ws-act ws-act-copy" type="button" disabled><Icon name="copy" size={14} />{c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!result} onClick={download}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={error ? 'error' : result ? 'ok' : undefined} aria-hidden />{error ? error : result ? `${result.pages} ${uiText(locale, '页', 'pages')} · ${formatBytes(result.size)}` : `${files.length} ${uiText(locale, '个 PDF', 'PDFs')} · ${files.length < 2 ? (uiText(locale, '至少需要 2 个文件', '2 or more needed')) : (uiText(locale, '可以合并', 'ready to merge'))}`}</WorkspaceStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (files.length === 0 ? ' ws-panes--single' : '')}>
          <WsPanel
            className={files.length === 0 ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF files')}
            meta={files.length ? `${files.length}` : undefined}
            tools={files.length ? <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { setFiles([]); setResult(null); setError(''); }}><Icon name="trash" size={15} /></button> : undefined}
          >
            <div className={'ws-drop-body' + (files.length === 0 ? ' ws-drop-body--hero' : '')}>
              <DropZone accept="application/pdf" multiple label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')} hint={uiText(locale, '可以添加多个，按列表顺序合并', 'Add several — merged in list order')} onFiles={(picked) => { setFiles((prev) => [...prev, ...picked]); setResult(null); }} />
              {files.length > 0 && (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={f.name + i}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{f.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={uiText(locale, '上移', 'Move up')}>↑</button>
                        <button className="ws-mini-btn" type="button" disabled={i === files.length - 1} onClick={() => move(i, 1)} aria-label={uiText(locale, '下移', 'Move down')}>↓</button>
                        <button className="ws-mini-btn" type="button" onClick={() => { setFiles(files.filter((_, idx) => idx !== i)); setResult(null); }}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {files.length > 0 && (<WsPanel title={uiText(locale, '预览与结果', 'Preview & result')} meta={result ? `${result.pages} ${uiText(locale, '页', 'pages')}` : undefined}>
            {result ? (
              <div className="ws-result-pad ws-result-stack">
                <div className="ws-success-card">
                  <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                  <div><strong>{uiText(locale, '合并完成', 'Merge complete')}</strong><p>{result.pages} {uiText(locale, '页', 'pages')} · {formatBytes(result.size)}</p></div>
                </div>
                <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{uiText(locale, '下载合并后的 PDF', 'Download merged PDF')}</button>
                {files[0] && <div className="ws-pdf-preview"><PdfPreview file={files[0]} /></div>}
              </div>
            ) : files[0] ? (
              <div className="ws-pdf-preview"><PdfPreview file={files[0]} /></div>
            ) : (
              <WsEmpty icon="file-text" title={c.emptyResultTitle} body={uiText(locale, '添加至少 2 个 PDF，右侧会先预览第一个文件。', 'Add at least 2 PDFs; the first one is previewed here.')} />
            )}
          </WsPanel>)}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={files.length < 2 || busy} onClick={merge}><Icon name="layers" size={14} />{busy ? c.running : (uiText(locale, '合并 PDF', 'Merge PDFs'))}</button>
          <button className="btn ws-btn-full" type="button" disabled={!result} onClick={download}><Icon name="download" size={14} />{c.download}</button>
        </WsSection>
        <WsSection title={uiText(locale, '合并顺序', 'Order')}>
          <p className="ws-aside-hint">{files.length < 2 ? (files.length === 0 ? (uiText(locale, '先选择 2 个以上 PDF，按钮才会亮。', 'Pick 2 or more PDFs and the merge button lights up.')) : (uiText(locale, '再选 1 个 PDF 就能合并（当前 1 个）。', 'Add one more PDF to merge (1 of 2).'))) : (uiText(locale, '使用左侧文件列表的 ↑ ↓ 调整页面顺序。', 'Use ↑ ↓ in the file list to reorder pages.'))}</p>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">pdf-merge</dd></div><div><dt>{c.inputType}</dt><dd>{uiText(locale, '多个 PDF', 'PDFs')}</dd></div><div><dt>{c.outputType}</dt><dd>PDF</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
