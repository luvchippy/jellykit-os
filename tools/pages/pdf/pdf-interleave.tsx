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
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOut { name: string; blob: Blob }
interface Counts { front: number; back: number; total: number }

/** Merge Front & Back Scans: two PDFs interleaved as front 1, back 1, front 2, back 2… */
export default function PdfInterleavePage({ locale }: PageProps) {
  const tool = useTool('pdf-interleave', { auto: false });
  const c = wsCopy(locale);
  const files = tool.files;
  const [picked, setPicked] = useState(0);
  const [out, setOut] = useState<LocalOut | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setOut(null); setCounts(null); setError(''); setPicked(0); }, [files]);
  useEffect(() => { if (picked >= files.length) setPicked(0); }, [files.length, picked]);

  const merge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const front = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
      const back = await PDFDocument.load(await files[1].arrayBuffer(), { ignoreEncryption: true });
      const doc = await PDFDocument.create();
      const max = Math.max(front.getPageCount(), back.getPageCount());
      for (let i = 0; i < max; i++) {
        if (i < front.getPageCount()) { const [p] = await doc.copyPages(front, [i]); doc.addPage(p); }
        if (i < back.getPageCount()) { const [p] = await doc.copyPages(back, [i]); doc.addPage(p); }
      }
      const bytes = await doc.save();
      setOut({ name: 'interleaved.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
      setCounts({ front: front.getPageCount(), back: back.getPageCount(), total: doc.getPageCount() });
    } catch (e) {
      setOut(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-interleave')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const selected = files[picked] as File | undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={files.length < 2 || busy} onClick={() => void merge()}>
          <Icon name="layers" size={14} />{busy ? c.running : uiText(locale, '交错合并', 'Interleave')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : busy ? c.running : out && counts ? `${counts.front} + ${counts.back} → ${counts.total} ${uiText(locale, '页', 'pages')}` : files.length < 2 ? uiText(locale, '需要 2 个 PDF：第一个是正面，第二个是反面', '2 PDFs needed: first is front, second is back') : uiText(locale, '可以交错合并', 'Ready to interleave')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '正面与反面', 'Front & back files')}
            meta={files.length ? `${files.length} / 2` : undefined}
            tools={files.length ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!files.length ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                multiple
                label={files.length ? uiText(locale, '继续添加或替换 PDF', 'Add or replace PDFs') : uiText(locale, '拖入 2 个 PDF，或点击选择', 'Drop 2 PDFs, or click to choose')}
                hint={uiText(locale, '第 1 个 = 正面，第 2 个 = 反面；按正面 1、反面 1、正面 2… 合并', '1st = front, 2nd = back; merged as front 1, back 1, front 2…')}
                onFiles={(pickedFiles) => { if (pickedFiles.length) tool.setFiles(pickedFiles.slice(0, 2)); }}
              />
              {files.length > 0 && (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={f.name + i} style={i === picked ? { borderColor: 'var(--accent)' } : undefined}>
                      <span className="ws-file-name">
                        <b className="ws-file-index">{i + 1}</b>
                        <Icon name="file-text" size={14} />{f.name}
                        <span className="hint">{i === 0 ? uiText(locale, '正面', 'Front') : uiText(locale, '反面', 'Back')}</span>
                      </span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => setPicked(i)}>{uiText(locale, '预览', 'Preview')}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {files.length === 2 && (
                <button className="btn" type="button" onClick={() => tool.setFiles([files[1], files[0]])}>
                  <Icon name="layers" size={14} />{uiText(locale, '交换正反面', 'Swap front & back')}
                </button>
              )}
              {selected && <div className="ws-pdf-preview"><PdfPreview file={selected} /></div>}
            </div>
          </WsPanel>
          <WsPanel
            title={title}
            meta={out && counts ? `${counts.total} ${uiText(locale, '页', 'pages')}` : busy ? c.running : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            {preview ? (
              <div className="ws-drop-body">
                <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                <div style={{ display: 'grid', gap: 4 }}>
                  <ResultRow label={uiText(locale, '正面页数', 'Front pages')} value={String(counts?.front ?? 0)} />
                  <ResultRow label={uiText(locale, '反面页数', 'Back pages')} value={String(counts?.back ?? 0)} />
                  <ResultRow label={uiText(locale, '合并后页数', 'Merged pages')} value={String(counts?.total ?? 0)} />
                  <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out?.blob.size ?? 0)} />
                </div>
              </div>
            ) : (
              <WsEmpty icon="layers" title={files.length < 2 ? uiText(locale, '等待两个 PDF', 'Waiting for two PDFs') : c.emptyResultTitle} body={uiText(locale, '选择正面与反面两个文件后点击“交错合并”，结果会按正面 1、反面 1、正面 2……排列。', 'Pick the front and back files, then press Interleave — pages come out as front 1, back 1, front 2…')} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={files.length < 2 || busy} onClick={() => void merge()}>
            <Icon name="layers" size={14} />{busy ? c.running : uiText(locale, '交错合并', 'Interleave pages')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={files.length !== 2} onClick={() => tool.setFiles([files[1], files[0]])}>
            <Icon name="layers" size={14} />{uiText(locale, '交换正反面', 'Swap front & back')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '适合双面扫描仪一次扫出两份文件的情况：正面文档和反面文档按页交错，恢复正确的阅读顺序。页数不同时，多出来的页面会按原顺序追加在后面。', 'For duplex scanners that output two files: front and back are interleaved page by page. If lengths differ, extra pages are appended in order.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}