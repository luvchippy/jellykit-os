'use client';

import { useEffect, useState } from 'react';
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
  const css = '@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#111;line-height:1.65;font-size:12pt;margin:0;padding:24px;background:#fff}h1{font-size:20pt}h2{font-size:16pt}h3{font-size:13.5pt}p{margin:0 0 .7em}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:5px 8px;text-align:left}pre{background:#f4f4f6;padding:10px;border-radius:6px;white-space:pre-wrap}code{font-family:monospace}blockquote{border-left:3px solid #bbb;margin:0 0 .8em;padding-left:12px;color:#444}img{max-width:100%}a{color:#2456d6}';
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeHtml(title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
}

function sanitizeHtml(input: string): string {
  const dom = new DOMParser().parseFromString(input, 'text/html');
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

export default function HtmlToPdfPage({ locale }: PageProps) {
  const tool = useTool('html-to-pdf');
  const c = wsCopy(locale);
  const [printing, setPrinting] = useState(false);
  const [clean, setClean] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    const next = sanitizeHtml(tool.text);
    setClean(next);
    setPreview(htmlDoc(next, 'html-to-pdf'));
  }, [tool.text]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('html-to-pdf')!, locale);
  const out = tool.result?.files?.[0];
  const printPdf = () => {
    setPrinting(true);
    printHtml(preview, () => setPrinting(false));
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false}>
        <button className="ws-act" type="button" disabled={!clean.trim() || printing} onClick={printPdf}>
          <Icon name="download" size={14} />{printing ? c.running : uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : out ? out.name + ' · ' + formatBytes(out.blob.size) : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="HTML"
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea
              className="ws-textarea"
              aria-label="HTML"
              placeholder={c.inputPlaceholder}
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
              wrap="off"
            />
          </WsPanel>
          <WsPanel title={uiText(locale, '净化预览', 'Sanitised preview')} meta={clean ? clean.length + ' ' + c.chars : undefined}>
            {clean.trim() ? (
              <iframe title={title} sandbox="" srcDoc={preview} style={{ width: '100%', height: '100%', minHeight: 420, border: 0, background: '#fff' }} />
            ) : (
              <WsEmpty icon="code" title={c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!clean.trim() || printing} onClick={printPdf}>
            <Icon name="download" size={14} />{uiText(locale, '打印 / 另存为 PDF', 'Print / Save as PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载纯文字 PDF', 'Download text-only PDF')}
          </button>
        </WsSection>
        <WsSection title={specText(locale, 'Notes')}>
          <p className="ws-aside-hint">
            {uiText(locale, '脚本、iframe、表单和内联事件会被移除。打印会保留样式，导出按钮下载的是引擎生成的纯文字 PDF。', 'Scripts, iframes, forms and inline events are stripped. Printing keeps the styles; the Export button downloads the engine’s plain-text PDF.')}
          </p>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">html-to-pdf</dd></div>
            <div><dt>{c.inputType}</dt><dd>HTML</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
