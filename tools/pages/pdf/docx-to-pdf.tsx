'use client';

import { useEffect, useState } from 'react';
import { unzipSync } from 'fflate';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function htmlDoc(body: string, title: string): string {
  const css = '@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#111;line-height:1.65;font-size:12pt;margin:0;padding:24px;background:#fff}h1{font-size:20pt}h2{font-size:16pt}h3{font-size:13.5pt}p{margin:0 0 .7em}pre{background:#f4f4f6;padding:10px;border-radius:6px;white-space:pre-wrap}code{font-family:monospace}';
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeHtml(title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
}

function printHtml(html: string, done: () => void): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(iframe);
  const win = iframe.contentWindow;
  const idoc = win?.document;
  if (!win || !idoc) { iframe.remove(); done(); return; }
  idoc.open(); idoc.write(html); idoc.close();
  window.setTimeout(() => {
    try { win.focus(); win.print(); } finally {
      window.setTimeout(() => { iframe.remove(); done(); }, 1500);
    }
  }, 250);
}

function docxToHtml(xml: string): { html: string; paragraphs: number; words: number } {
  const dom = new DOMParser().parseFromString(xml, 'application/xml');
  if (dom.getElementsByTagName('parsererror').length) throw new Error('Invalid DOCX document.xml');
  const paras = Array.from(dom.getElementsByTagName('*')).filter((el) => el.localName === 'p');
  const parts: string[] = [];
  let words = 0;
  let count = 0;
  for (const p of paras) {
    let text = '';
    for (const node of Array.from(p.getElementsByTagName('*'))) {
      if (node.localName === 't') text += node.textContent ?? '';
      else if (node.localName === 'tab') text += '\t';
      else if (node.localName === 'br') text += '\n';
    }
    const styleEl = Array.from(p.getElementsByTagName('*')).find((el) => el.localName === 'pStyle');
    const style = styleEl?.getAttribute('w:val') ?? styleEl?.getAttribute('val') ?? '';
    const heading = /^Heading([1-6])$/i.exec(style);
    const list = Array.from(p.getElementsByTagName('*')).some((el) => el.localName === 'numPr');
    const safe = escapeHtml(text);
    if (!text.trim()) { parts.push('<p>&nbsp;</p>'); continue; }
    count += 1;
    words += text.trim().split(/\s+/).length;
    if (heading) parts.push('<h' + heading[1] + '>' + safe + '</h' + heading[1] + '>');
    else if (list) parts.push('<p style="margin-left:1.2em">• ' + safe.replace(/\n/g, '<br>') + '</p>');
    else parts.push('<p>' + safe.replace(/\n/g, '<br>') + '</p>');
  }
  if (!parts.length) throw new Error('No readable paragraphs in this document');
  return { html: parts.join(''), paragraphs: count, words };
}

export default function DocxToPdfPage({ locale }: PageProps) {
  const tool = useTool('docx-to-pdf', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [doc, setDoc] = useState<{ html: string; paragraphs: number; words: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!file) { setDoc(null); setError(''); setBusy(false); return; }
    let alive = true;
    setBusy(true);
    setError('');
    (async () => {
      try {
        const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => f.name === 'word/document.xml' });
        const bytes = zip['word/document.xml'];
        if (!bytes) throw new Error('word/document.xml not found — is this a .docx file?');
        const xml = new TextDecoder('utf-8').decode(bytes);
        const parsed = docxToHtml(xml);
        if (alive) setDoc(parsed);
      } catch (e) {
        if (alive) { setDoc(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('docx-to-pdf')!, locale);
  const printPdf = () => {
    if (!doc) return;
    setPrinting(true);
    printHtml(htmlDoc(doc.html, file?.name ?? 'document'), () => setPrinting(false));
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!doc || busy || printing} onClick={printPdf}>
          <Icon name="download" size={14} />{printing ? c.running : uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : doc ? 'ok' : undefined}>
        {busy ? c.running : error ? error : doc ? doc.paragraphs + ' ' + specText(locale, 'Paragraphs') + ' · ' + doc.words + ' ' + c.words : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, 'Word 文档', 'Word document')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept={tool.spec.accept ?? '.docx'}
                label={uiText(locale, '拖入 DOCX，或点击选择', 'Drop DOCX here, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && (
                <div className="tk-file-card">
                  <Icon name="file-text" size={16} />
                  <span>{file.name}</span>
                  <small>{formatBytes(file.size)}</small>
                </div>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel title={uiText(locale, '预览与打印', 'Preview & print')} meta={doc ? doc.paragraphs + ' ' + specText(locale, 'Paragraphs') : undefined}>
              {doc ? (
                <iframe title={title} sandbox="" srcDoc={htmlDoc(doc.html, file.name)} style={{ width: '100%', height: '100%', minHeight: 420, border: 0, background: '#fff' }} />
              ) : (
                <WsEmpty icon="file-text" title={busy ? c.running : c.emptyResultTitle} body={error || uiText(locale, '解析后会在这里预览。', 'The parsed document is previewed here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!doc || busy || printing} onClick={printPdf}>
            <Icon name="download" size={14} />{uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!file} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={specText(locale, 'Notes')}>
          <p className="ws-aside-hint">
            {uiText(locale, '在浏览器打印对话框里选择“另存为 PDF”，文字可选中且支持任意语言。DOCX 按段落提取，复杂排版与图片不会保留。', 'Choose Save as PDF in the browser print dialog — text stays selectable and any language works. Paragraphs are extracted; complex layout and images are not kept.')}
          </p>
        </WsSection>
      </WsAside>
    </>
  );
}
