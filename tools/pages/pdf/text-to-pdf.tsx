'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface CanvasOpts { fontSize: number; margin: number; pageSize: 'a4' | 'letter'; }

/** Unicode-safe renderer: lays text out on canvas pages and embeds each page as a PNG in a PDF. */
async function buildCanvasPdf(text: string, opts: CanvasOpts): Promise<{ blob: Blob; pages: number }> {
  const pageW = opts.pageSize === 'letter' ? 612 : 595.28;
  const pageH = opts.pageSize === 'letter' ? 792 : 841.89;
  const scale = 2;
  const marginPt = Math.max(12, Math.min(120, opts.margin));
  const fontSizePt = Math.max(6, Math.min(36, opts.fontSize));
  const lineHeightPt = fontSizePt * 1.55;
  const probe = document.createElement('canvas').getContext('2d')!;
  const fontCss = `${fontSizePt * scale}px system-ui, -apple-system, sans-serif`;
  probe.font = fontCss;
  const maxWidthPx = (pageW - marginPt * 2) * scale;
  const lines: string[] = [];
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!raw) { lines.push(''); continue; }
    const tokens = raw.match(/\S+\s*/g) ?? [raw];
    let line = '';
    for (const token of tokens) {
      if (probe.measureText(line + token).width <= maxWidthPx) { line += token; continue; }
      if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
      if (probe.measureText(token).width <= maxWidthPx) { line = token; continue; }
      let chunk = '';
      for (const ch of token) {
        if (chunk && probe.measureText(chunk + ch).width > maxWidthPx) { lines.push(chunk); chunk = ''; }
        chunk += ch;
      }
      line = chunk;
    }
    if (line.trim()) lines.push(line.trimEnd());
  }
  if (!lines.length) lines.push('');
  const linesPerPage = Math.max(1, Math.floor((pageH - marginPt * 2) / lineHeightPt));
  const pageCount = Math.max(1, Math.ceil(lines.length / linesPerPage));
  const doc = await PDFDocument.create();
  for (let p = 0; p < pageCount; p++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(pageW * scale);
    canvas.height = Math.round(pageH * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1a1a1a';
    ctx.font = fontCss;
    ctx.textBaseline = 'top';
    const chunk = lines.slice(p * linesPerPage, (p + 1) * linesPerPage);
    chunk.forEach((line, i) => {
      if (line) ctx.fillText(line, marginPt * scale, (marginPt + i * lineHeightPt) * scale);
    });
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('Canvas export failed');
    const image = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
    const page = doc.addPage([pageW, pageH]);
    page.drawImage(image, { x: 0, y: 0, width: pageW, height: pageH });
  }
  const bytes = await doc.save();
  return { blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), pages: pageCount };
}

/** Text to PDF: live engine output, with a canvas renderer for Unicode text the built-in font cannot encode. */
export default function TextToPdfPage({ locale }: PageProps) {
  const tool = useTool('text-to-pdf');
  const c = wsCopy(locale);
  const engineOut = tool.result?.files?.[0];
  const engineFile = useMemo(() => (engineOut ? new File([engineOut.blob], engineOut.name, { type: 'application/pdf' }) : null), [engineOut]);
  const [local, setLocal] = useState<{ file: File; blob: Blob; pages: number } | null>(null);
  const [localBusy, setLocalBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const [fontSize, setFontSize] = useState(12);
  const [margin, setMargin] = useState(48);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const attempted = useRef('');
  const errorText = useRef('');

  async function renderLocal() {
    const value = tool.text;
    if (!value.trim()) return;
    setLocalBusy(true);
    setLocalError('');
    try {
      const result = await buildCanvasPdf(value, { fontSize, margin, pageSize });
      setLocal({ file: new File([result.blob], 'text.pdf', { type: 'application/pdf' }), blob: result.blob, pages: result.pages });
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  useEffect(() => {
    setLocal(null);
    setLocalError('');
    attempted.current = '';
  }, [tool.text]);

  useEffect(() => {
    errorText.current = tool.error ? tool.text : '';
  }, [tool.error, tool.text]);

  useEffect(() => {
    if (!tool.error || errorText.current !== tool.text) return;
    if (!tool.text.trim() || attempted.current === tool.text) return;
    attempted.current = tool.text;
    void renderLocal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.error, tool.text]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('text-to-pdf')!, locale);
  const activeFile = local?.file ?? engineFile;
  const activeBlob = local?.blob ?? engineOut?.blob;
  const lines = tool.text.trim() ? tool.text.split(/\r?\n/).length : 0;
  const tone = local ? 'ok' : tool.error ? (localError ? 'error' : 'warn') : engineFile ? 'ok' : undefined;
  const statusText = local
    ? `${local.pages} ${specText(locale, 'Pages')} · ${formatBytes(local.blob.size)} · Canvas`
    : engineFile
      ? `${formatBytes(engineFile.size)} · Engine`
      : tool.error
        ? localBusy
          ? uiText(locale, '内置引擎不支持这些字符，正在用画布渲染…', 'The engine cannot encode these characters; rendering on canvas…')
          : localError || tool.error
        : tool.busy || localBusy
          ? c.running
          : `${lines} ${c.lines} · ${[...tool.text].length} ${c.chars}`;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!activeBlob} onClick={() => { if (activeBlob && activeFile) downloadBlob(activeBlob, activeFile.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>{statusText}</ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={`${lines} ${c.lines} · ${[...tool.text].length} ${c.chars}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea
              className="ws-textarea"
              aria-label={specText(locale, 'Text')}
              placeholder={c.inputPlaceholder}
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
            />
          </WsPanel>
          <WsPanel
            title={title}
            meta={activeFile ? formatBytes(activeFile.size) : tool.busy || localBusy ? c.running : undefined}
            tools={activeBlob && activeFile ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(activeBlob, activeFile.name)}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            {activeFile ? (
              <div className="ws-drop-body">
                {local && <p className="ws-aside-hint">{uiText(locale, '当前预览来自画布渲染器（支持中文等任意字符）。', 'The preview comes from the canvas renderer (supports Chinese and other scripts).')}</p>}
                <div className="ws-pdf-preview"><PdfPreview file={activeFile} /></div>
              </div>
            ) : (
              <WsEmpty
                icon="file-text"
                title={tool.busy || localBusy ? c.running : tool.error ? uiText(locale, '内置引擎无法生成', 'The engine could not render this') : c.emptyResultTitle}
                body={tool.error && !localBusy ? (localError || uiText(locale, '正在尝试画布渲染…', 'Trying the canvas renderer…')) : c.emptyResultBody}
              />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '画布渲染', 'Canvas renderer')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Font size')}<b>{fontSize}pt</b></span>
              <input className="ws-range" type="range" min={8} max={24} step={1} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Margin')}<b>{margin}pt</b></span>
              <input className="ws-range" type="range" min={24} max={96} step={4} value={margin} onChange={(e) => setMargin(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '页面尺寸', 'Page size')}</span>
              <select className="ws-select" value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}>
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
              </select>
            </label>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={!tool.text.trim() || localBusy} onClick={() => void renderLocal()}>
              <Icon name="wand" size={14} />{localBusy ? c.running : uiText(locale, '用画布重新渲染', 'Render with canvas')}
            </button>
            {localError && <p className="ws-aside-hint" style={{ color: 'var(--danger)' }}>{localError}</p>}
            <p className="ws-aside-hint">{uiText(locale, '画布渲染器把文字画到页面上再嵌入 PDF，支持中文、日文、韩文等任意字符；内置引擎的文字无法显示时也会自动切换到这里。', 'The canvas renderer draws text onto pages and embeds them, supporting Chinese, Japanese, Korean and any other script. It also takes over automatically when the built-in font cannot encode the text.')}</p>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!activeBlob} onClick={() => { if (activeBlob && activeFile) downloadBlob(activeBlob, activeFile.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '内置引擎使用 Helvetica 字体，速度快但只支持拉丁字符；画布渲染版面更接近网页排版。', 'The built-in engine uses Helvetica — fast, but Latin characters only; the canvas renderer matches web typography more closely.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
