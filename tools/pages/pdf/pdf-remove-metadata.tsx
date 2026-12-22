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
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface MetaSnapshot { title: string; author: string; subject: string; keywords: string; creator: string; producer: string; xmp: boolean }
interface LocalOut { name: string; blob: Blob }

const EMPTY: MetaSnapshot = { title: '', author: '', subject: '', keywords: '', creator: '', producer: '', xmp: false };

/** Remove PDF Metadata: clears Info dictionary entries and removes the catalog XMP stream, then reports what changed. */
export default function PdfRemoveMetadataPage({ locale }: PageProps) {
  const tool = useTool('pdf-remove-metadata', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [before, setBefore] = useState<MetaSnapshot>(EMPTY);
  const [after, setAfter] = useState<MetaSnapshot>(EMPTY);
  const [out, setOut] = useState<LocalOut | null>(null);
  const [removed, setRemoved] = useState(0);
  const [pages, setPages] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setOut(null); setBefore(EMPTY); setAfter(EMPTY); setRemoved(0); setPages(0); setBusy(false); setError(''); return; }
    let cancelled = false;
    setOut(null);
    setBusy(true);
    setError('');
    (async () => {
      try {
        const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const snap: MetaSnapshot = {
          title: doc.getTitle() ?? '',
          author: doc.getAuthor() ?? '',
          subject: doc.getSubject() ?? '',
          keywords: doc.getKeywords() ?? '',
          creator: doc.getCreator() ?? '',
          producer: doc.getProducer() ?? '',
          xmp: doc.catalog.has(PDFName.of('Metadata')),
        };
        const count = [snap.title, snap.author, snap.subject, snap.keywords, snap.creator, snap.producer].filter((v) => v.trim().length > 0).length + (snap.xmp ? 1 : 0);
        const infoRef = doc.context.trailerInfo.Info as unknown;
        if (infoRef) {
          const info = doc.context.lookup(infoRef as never);
          if (info instanceof PDFDict) {
            for (const key of ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate', 'Trapped']) {
              info.delete(PDFName.of(key));
            }
          }
        }
        doc.catalog.delete(PDFName.of('Metadata'));
        const bytes = await doc.save();
        const check = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (!cancelled) {
          setBefore(snap);
          setAfter({
            title: check.getTitle() ?? '',
            author: check.getAuthor() ?? '',
            subject: check.getSubject() ?? '',
            keywords: check.getKeywords() ?? '',
            creator: check.getCreator() ?? '',
            producer: check.getProducer() ?? '',
            xmp: check.catalog.has(PDFName.of('Metadata')),
          });
          setRemoved(count);
          setPages(check.getPageCount());
          setOut({ name: file.name.replace(/\.pdf$/i, '') + '-clean.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
        }
      } catch (e) {
        if (!cancelled) { setOut(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-remove-metadata')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const rowsBefore: [string, string][] = [
    [specText(locale, 'Title'), before.title],
    [specText(locale, 'Author'), before.author],
    [uiText(locale, '主题', 'Subject'), before.subject],
    [uiText(locale, '关键词', 'Keywords'), before.keywords],
    [uiText(locale, '创建程序', 'Creator'), before.creator],
    [uiText(locale, '生成软件', 'Producer'), before.producer],
    ['XMP', before.xmp ? uiText(locale, '存在', 'present') : uiText(locale, '无', 'none')],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : busy ? c.running : out ? `${removed} ${uiText(locale, '项元数据已清除', 'metadata items removed')} · ${pages} ${uiText(locale, '页', 'pages')} · ${formatBytes(out.blob.size)}` : c.dropHint}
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
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {preview ? (
                <div className="ws-drop-body">
                  {removed > 0 ? (
                    <div className="ws-success-card">
                      <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                      <div><strong>{uiText(locale, '元数据已清除', 'Metadata removed')}</strong><p>{removed} {uiText(locale, '项 · 输出保留原页面内容', 'items · page content kept')}</p></div>
                    </div>
                  ) : (
                    <p className="ws-aside-hint">{uiText(locale, '原文件本来就没有可见元数据，已重新保存。', 'The source had no visible metadata; it was re-saved.')}</p>
                  )}
                  <div className="tk-result-grid">
                    {rowsBefore.map(([label, value]) => (
                      <div className="tk-result-tile" key={label}><span>{label}</span><strong style={{ fontSize: 13, wordBreak: 'break-all' }}>{value || '—'}</strong></div>
                    ))}
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                </div>
              ) : (
                <WsEmpty icon="shield" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '清除结果', 'Cleanup result')}>
          <ResultRow label={uiText(locale, '清除项', 'Items removed')} value={String(removed)} />
          <ResultRow label={specText(locale, 'Title')} value={after.title || '—'} />
          <ResultRow label={specText(locale, 'Author')} value={after.author || '—'} />
          <ResultRow label={uiText(locale, '生成软件', 'Producer')} value={after.producer || '—'} />
          <ResultRow label="XMP" value={after.xmp ? uiText(locale, '存在', 'present') : uiText(locale, '无', 'none')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '删除 Info 字典中的标题、作者、主题、关键词、创建/修改时间等条目，并移除文档目录中的 XMP 元数据流。', 'Deletes Title, Author, Subject, Keywords, dates and more from the Info dictionary, and removes the catalog XMP metadata stream.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}