'use client';

import { useEffect, useState } from 'react';
import { marked } from 'marked';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function htmlDoc(body: string, title: string): string {
  const css = '@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#111;line-height:1.7;font-size:12pt;margin:0;padding:24px;background:#fff}h1{font-size:22pt;border-bottom:1px solid #ddd;padding-bottom:.2em}h2{font-size:17pt}h3{font-size:14pt}p{margin:0 0 .8em}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:5px 8px;text-align:left}pre{background:#f4f4f6;padding:10px;border-radius:6px;overflow:auto;white-space:pre-wrap}code{font-family:ui-monospace,SFMono-Regular,monospace;font-size:.92em}blockquote{border-left:3px solid #c9ccd4;margin:0 0 .8em;padding-left:12px;color:#555}img{max-width:100%}a{color:#2456d6}hr{border:0;border-top:1px solid #ddd;margin:1.2em 0}';
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeHtml(title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
}

function sanitizeFragment(html: string): string {
  const dom = new DOMParser().parseFromString(html, 'text/html');
  dom.querySelectorAll('script,iframe,object,embed,form,input,button,textarea,select,link,meta,base').forEach((el) => el.remove());
  dom.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || ((name === 'href' || name === 'src') && (value.startsWith('javascript:') || value.startsWith('data:text/html')))) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return dom.body ? dom.body.innerHTML : '';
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

export default function MarkdownToPdfPage({ locale }: PageProps) {
  const tool = useTool('markdown-to-pdf');
  const c = wsCopy(locale);
  const [printing, setPrinting] = useState(false);
  const [rendered, setRendered] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    let next = '';
    try {
      const raw = marked.parse(tool.text, { async: false });
      next = sanitizeFragment(typeof raw === 'string' ? raw : '');
    } catch {
      next = '<pre>' + escapeHtml(tool.text) + '</pre>';
    }
    setRendered(next);
    setPreview(htmlDoc(next, 'markdown-to-pdf'));
  }, [tool.text]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('markdown-to-pdf')!, locale);
  const out = tool.result?.files?.[0];
  const printPdf = () => {
    setPrinting(true);
    printHtml(preview, () => setPrinting(false));
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false}>
        <button className="ws-act" type="button" disabled={!tool.text.trim() || printing} onClick={printPdf}>
          <Icon name="download" size={14} />{printing ? c.running : uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : tool.text.trim() ? (out ? out.name + ' · ' + formatBytes(out.blob.size) : c.running) : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="Markdown"
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea
              className="ws-textarea"
              aria-label="Markdown"
              placeholder={c.inputPlaceholder}
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
              wrap="off"
            />
          </WsPanel>
          <WsPanel title={uiText(locale, '排版预览', 'Styled preview')} meta={rendered ? rendered.length + ' ' + c.chars : undefined}>
            {tool.text.trim() ? (
              <iframe title={title} sandbox="" srcDoc={preview} style={{ width: '100%', height: '100%', minHeight: 420, border: 0, background: '#fff' }} />
            ) : (
              <WsEmpty icon="book" title={c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!tool.text.trim() || printing} onClick={printPdf}>
            <Icon name="download" size={14} />{uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载纯文字 PDF', 'Download text-only PDF')}
          </button>
        </WsSection>
        <WsSection title={specText(locale, 'Notes')}>
          <p className="ws-aside-hint">
            {uiText(locale, '标题、列表、表格、代码块和引用会被渲染。点“打印 / 另存为 PDF”在浏览器打印对话框里保存带样式的 PDF；导出按钮下载引擎生成的纯文字 PDF。', 'Headings, lists, tables, code blocks and quotes are rendered. Click Print / Save as PDF to save the styled PDF from the browser dialog; Export downloads the engine’s plain-text PDF.')}
          </p>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">markdown-to-pdf</dd></div>
            <div><dt>{c.inputType}</dt><dd>Markdown</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
