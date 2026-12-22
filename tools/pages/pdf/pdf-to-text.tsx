'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF to Text: extracted text with per-page tabs, stats rail and copy/download. */
export default function PdfToTextPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-text');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const [extracted, setExtracted] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setExtracted('');
    if (!outFile) return;
    let alive = true;
    outFile.blob.text()
      .then((value) => { if (alive) { setExtracted(value); setLoaded(true); } })
      .catch(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, [outFile]);

  const pages = useMemo(() => {
    const parts: { page: number; text: string }[] = [];
    const re = /^--- page (\d+) ---\s*$/gm;
    let match: RegExpExecArray | null;
    let last: { page: number; start: number } | null = null;
    while ((match = re.exec(extracted))) {
      if (last) parts.push({ page: last.page, text: extracted.slice(last.start, match.index).trim() });
      last = { page: Number(match[1]), start: re.lastIndex };
    }
    if (last) parts.push({ page: last.page, text: extracted.slice(last.start).trim() });
    if (!parts.length && extracted.trim()) parts.push({ page: 1, text: extracted.trim() });
    return parts;
  }, [extracted]);

  useEffect(() => { setPage(0); }, [extracted]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-to-text')!, locale);
  const current = pages[page]?.text ?? '';
  const copy = async () => {
    const ok = await copyText(extracted);
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };
  const lines = extracted ? extracted.split(/\r?\n/).length : 0;
  const words = extracted.trim() ? extracted.trim().split(/\s+/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : extracted ? 'ok' : undefined}>
        {tool.error ? tool.error : extracted ? `${pages.length} ${specText(locale, 'Pages')} · ${[...extracted].length} ${c.chars}` : c.dropHint}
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
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={extracted ? `${pages.length} ${specText(locale, 'Pages')}` : tool.busy ? c.running : undefined}
              tools={extracted ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {pages.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                  {pages.length > 1 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '10px 12px', borderBottom: '1px solid var(--edge)', flex: 'none' }}>
                      {pages.map((p, i) => (
                        <button key={p.page} type="button" className="ws-mini-btn" style={i === page ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => setPage(i)}>{p.page}</button>
                      ))}
                    </div>
                  )}
                  <pre className="tk-pre" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>{current || ' '}</pre>
                </div>
              ) : (
                <WsEmpty
                  icon="file-text"
                  title={tool.busy || !loaded ? c.running : uiText(locale, '没有可提取的文字', 'No text layer found')}
                  body={tool.busy || !loaded ? c.emptyResultBody : uiText(locale, '这可能是扫描件或纯图片 PDF，试试“PDF 转图片”或 OCR。', 'This may be a scanned or image-only PDF. Try PDF to Images or OCR instead.')}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="tk-metrics">
            <div className="tk-metric"><span>{specText(locale, 'Pages')}</span><strong>{pages.length}</strong></div>
            <div className="tk-metric"><span>{c.chars}</span><strong>{[...extracted].length}</strong></div>
            <div className="tk-metric"><span>{c.words}</span><strong>{words}</strong></div>
            <div className="tk-metric"><span>{c.lines}</span><strong>{lines}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!extracted} onClick={() => void copy()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download} (.txt)
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
