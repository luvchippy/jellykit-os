'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function splitPages(text: string): { page: number; text: string }[] {
  const parts: { page: number; text: string }[] = [];
  const re = /^--- page (\d+) ---\s*$/gm;
  let match: RegExpExecArray | null;
  let last: { page: number; start: number } | null = null;
  while ((match = re.exec(text))) {
    if (last) parts.push({ page: last.page, text: text.slice(last.start, match.index).trim() });
    last = { page: Number(match[1]), start: re.lastIndex };
  }
  if (last) parts.push({ page: last.page, text: text.slice(last.start).trim() });
  if (!parts.length && text.trim()) parts.push({ page: 1, text: text.trim() });
  return parts;
}

/** PDF to HTML: extract the text layer, then wrap each page in semantic HTML with a live preview. */
export default function PdfToHtmlPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-html');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const [extracted, setExtracted] = useState('');
  const [view, setView] = useState<'preview' | 'code'>('preview');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setExtracted('');
    if (!outFile) return;
    let alive = true;
    outFile.blob.text().then((value) => { if (alive) setExtracted(value); }).catch(() => { if (alive) setExtracted(''); });
    return () => { alive = false; };
  }, [outFile]);

  const pages = useMemo(() => splitPages(extracted), [extracted]);
  const html = useMemo(() => {
    if (!extracted.trim()) return '';
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const safeTitle = esc((file?.name ?? 'document.pdf').replace(/\.pdf$/i, ''));
    const sections = (pages.length ? pages : [{ page: 1, text: extracted }]).map((p) => {
      const paragraphs = p.text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
      const body = paragraphs.map((para) => `    <p>${esc(para).replace(/\n/g, '<br>')}</p>`).join('\n');
      return [`  <section id="page-${p.page}">`, `    <h2>Page ${p.page}</h2>`, body || '    <p></p>', '  </section>'].join('\n');
    }).join('\n');
    return [
      '<!doctype html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      `<title>${safeTitle}</title>`,
      '<style>',
      '  body { margin: 0; background: #f5f6f8; color: #1c1f2a; font: 15px/1.65 system-ui, sans-serif; }',
      '  main { max-width: 760px; margin: 0 auto; padding: 32px 20px; }',
      '  section { background: #fff; border: 1px solid #e3e6ee; border-radius: 10px; padding: 24px 28px; margin-bottom: 18px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }',
      '  h2 { margin: 0 0 14px; font-size: 13px; letter-spacing: .06em; text-transform: uppercase; color: #7a8194; font-weight: 700; }',
      '  p { margin: 0 0 12px; overflow-wrap: anywhere; }',
      '  p:last-child { margin-bottom: 0; }',
      '</style>',
      '</head>',
      '<body>',
      '<main>',
      sections,
      '</main>',
      '</body>',
      '</html>',
    ].join('\n');
  }, [extracted, pages, file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-to-html')!, locale);
  const baseName = (file?.name ?? 'document').replace(/\.pdf$/i, '');
  const copy = async () => {
    const ok = await copyText(html);
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };
  const downloadHtml = () => { if (html) downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), baseName + '.html'); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!html} onClick={() => void copy()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!html} onClick={downloadHtml}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : html ? 'ok' : undefined}>
        {tool.error ? tool.error : html ? `${pages.length} ${specText(locale, 'Pages')} · ${[...extracted].length} ${c.chars} → HTML ${html.length} ${c.chars}` : c.dropHint}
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
              meta={html ? `${pages.length} ${specText(locale, 'Pages')}` : tool.busy ? c.running : undefined}
              tools={html ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {html ? (
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                  <div className="tk-toolbar" style={{ padding: '10px 12px', borderBottom: '1px solid var(--edge)', flex: 'none' }}>
                    <div className="ws-seg" role="tablist" aria-label={uiText(locale, '视图', 'View')} style={{ width: 'auto' }}>
                      <button type="button" role="tab" aria-selected={view === 'preview'} className="ws-seg-btn" data-on={view === 'preview'} onClick={() => setView('preview')}>{uiText(locale, '预览', 'Preview')}</button>
                      <button type="button" role="tab" aria-selected={view === 'code'} className="ws-seg-btn" data-on={view === 'code'} onClick={() => setView('code')}>HTML</button>
                    </div>
                    <span className="hint tk-toolbar-end">{html.length} {c.chars}</span>
                  </div>
                  {view === 'preview' ? (
                    <iframe title={uiText(locale, 'HTML 预览', 'HTML preview')} sandbox="" srcDoc={html} style={{ flex: 1, width: '100%', minHeight: 320, border: 0, background: '#fff' }} />
                  ) : (
                    <pre className="tk-pre" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>{html}</pre>
                  )}
                </div>
              ) : (
                <WsEmpty icon="code" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '输出', 'Output')}>
          <div className="ws-fields">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Pages')}</span><strong className="mono">{pages.length}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{c.chars}</span><strong className="mono">{html.length}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '标题', 'Heading')}</span><strong className="mono">&lt;h2&gt;</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!html} onClick={downloadHtml}>
            <Icon name="download" size={14} />{uiText(locale, '下载 HTML', 'Download HTML')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="file-text" size={14} />{uiText(locale, '下载原始文本', 'Download raw text')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, 'HTML 由文字层生成：每页一个 section、段落转为 p，预览在沙箱 iframe 中渲染，不会执行脚本。', 'The HTML is built from the text layer: one section per page, paragraphs as p. The preview renders in a sandboxed iframe with no scripts.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
