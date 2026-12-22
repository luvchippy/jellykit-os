'use client';

import { useEffect, useRef, useState } from 'react';
import { unzipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface SlideInfo { index: number; title: string; paragraphs: number; }

function slideTexts(xml: string): string[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('a:p'));
  const out: string[] = [];
  for (const paragraph of paragraphs) {
    const line = Array.from(paragraph.getElementsByTagName('a:t')).map((t) => t.textContent ?? '').join('').trim();
    if (line) out.push(line);
  }
  return out;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const tokens = raw.match(/\S+\s*/g) ?? [];
    let line = '';
    for (const token of tokens) {
      if (ctx.measureText(line + token).width <= maxWidth) { line += token; continue; }
      if (line.trim()) { out.push(line.trimEnd()); line = ''; }
      if (ctx.measureText(token).width <= maxWidth) { line = token; continue; }
      let chunk = '';
      for (const ch of token) {
        if (chunk && ctx.measureText(chunk + ch).width > maxWidth) { out.push(chunk); chunk = ''; }
        chunk += ch;
      }
      line = chunk;
    }
    if (line.trim()) out.push(line.trimEnd());
  }
  return out;
}

async function renderSlide(title: string, body: string[], index: number, total: number): Promise<Blob> {
  const W = 1920;
  const H = 1080;
  const margin = 110;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3554f5';
  ctx.fillRect(0, 0, W, 16);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let y = 120;
  if (title) {
    ctx.font = '700 64px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#141826';
    const titleLines = wrapLines(ctx, title, W - margin * 2).slice(0, 3);
    for (const line of titleLines) { ctx.fillText(line, margin, y); y += 82; }
    ctx.fillStyle = '#3554f5';
    ctx.fillRect(margin, y + 8, 150, 8);
    y += 56;
  }
  if (body.length) {
    const available = H - y - 90;
    let size = 36;
    let lineHeight = Math.round(size * 1.5);
    let wrapped: string[] = [];
    for (;;) {
      ctx.font = `${size}px system-ui, -apple-system, sans-serif`;
      wrapped = [];
      for (const para of body) {
        wrapLines(ctx, para, W - margin * 2 - 34).forEach((line, idx) => wrapped.push(idx === 0 ? '• ' + line : '  ' + line));
      }
      if (wrapped.length * lineHeight <= available || size <= 16) break;
      size -= 2;
      lineHeight = Math.round(size * 1.5);
    }
    ctx.font = `${size}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#2a3040';
    for (const line of wrapped) {
      if (y + lineHeight > H - 70) break;
      ctx.fillText(line, margin, y);
      y += lineHeight;
    }
  }
  ctx.font = '26px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#8b92a5';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, W - margin, H - 54);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))), 'image/png');
  });
}

/** PowerPoint to PDF: unzip the PPTX with fflate, read slide text, re-lay it out on canvas pages with pdf-lib. */
export default function PptxToPdfPage({ locale }: PageProps) {
  const tool = useTool('pptx-to-pdf');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const runId = useRef(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [slides, setSlides] = useState<SlideInfo[]>([]);
  const [out, setOut] = useState<{ file: File; blob: Blob } | null>(null);

  const convert = async () => {
    if (!file) return;
    const mine = ++runId.current;
    setBusy(true);
    setError('');
    setOut(null);
    setSlides([]);
    try {
      const zip = unzipSync(new Uint8Array(await file.arrayBuffer()));
      const keys = Object.keys(zip)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
        .sort((a, b) => Number(/(\d+)\.xml$/.exec(a)?.[1] ?? 0) - Number(/(\d+)\.xml$/.exec(b)?.[1] ?? 0));
      if (!keys.length) throw new Error('No slides found in this PPTX file');
      const decoder = new TextDecoder('utf-8');
      const parsed = keys.map((k) => ({ texts: slideTexts(decoder.decode(zip[k])) }));
      if (mine !== runId.current) return;
      setSlides(parsed.map((s, i) => ({ index: i + 1, title: s.texts[0] ?? '', paragraphs: s.texts.length })));
      const doc = await PDFDocument.create();
      for (let i = 0; i < parsed.length; i++) {
        const png = await renderSlide(parsed[i].texts[0] ?? '', parsed[i].texts.slice(1), i, parsed.length);
        const image = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
        const page = doc.addPage([960, 540]);
        page.drawImage(image, { x: 0, y: 0, width: 960, height: 540 });
        if (mine !== runId.current) return;
      }
      const bytes = await doc.save();
      if (mine !== runId.current) return;
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      const name = file.name.replace(/\.pptx$/i, '') + '.pdf';
      setOut({ file: new File([blob], name, { type: 'application/pdf' }), blob });
    } catch (e) {
      if (mine === runId.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mine === runId.current) setBusy(false);
    }
  };

  useEffect(() => {
    if (!file) {
      runId.current += 1;
      setOut(null);
      setError('');
      setSlides([]);
      setBusy(false);
      return;
    }
    void convert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pptx-to-pdf')!, locale);
  const tone = error || tool.error ? 'error' : out ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.file.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>
        {error ? error : busy ? c.running : out ? `${slides.length} ${uiText(locale, '张幻灯片', 'slides')} · ${formatBytes(out.file.size)}` : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '幻灯片', 'Slides')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? '.pptx'}
                label={uiText(locale, '拖入 PPTX 文件，或点击选择', 'Drop a PPTX file, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && (
                <>
                  <div className="ws-file-row">
                    <span className="ws-file-name"><Icon name="file-text" size={14} />{file.name}</span>
                    <span className="ws-file-actions"><span className="hint">{formatBytes(file.size)}</span></span>
                  </div>
                  {slides.length > 0 && (
                    <div className="ws-filelist">
                      {slides.map((s) => (
                        <div className="ws-file-row" key={s.index}>
                          <span className="ws-file-name"><b className="ws-file-index">{s.index}</b>{s.title || uiText(locale, '（空幻灯片）', '(empty slide)')}</span>
                          <span className="ws-file-actions"><span className="hint">{s.paragraphs} {uiText(locale, '段', 'blocks')}</span></span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={out ? `${slides.length} ${uiText(locale, '张幻灯片', 'slides')}` : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, out.file.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {out ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{uiText(locale, '转换完成', 'Conversion complete')}</strong><p>{out.file.name} · {formatBytes(out.file.size)}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={out.file} /></div>
                </div>
              ) : (
                <WsEmpty
                  icon="file-text"
                  title={error ? uiText(locale, '转换失败', 'Conversion failed') : busy ? c.running : c.emptyResultTitle}
                  body={error || c.emptyResultBody}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void convert()}>
            <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '转换为 PDF', 'Convert to PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.file.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '在浏览器里解压 PPTX、读取每张幻灯片的文字，再用画布重新排版成 16:9 的 PDF 页面。原始主题、图片和动画不会被保留。', 'The PPTX is unzipped in the browser, each slide’s text is read, then re-laid out on 16:9 canvas pages. Original themes, images and animations are not preserved.')}</p>
        </WsSection>
        {tool.result?.text && (
          <WsSection title={uiText(locale, '内置引擎说明', 'Engine note')}>
            <p className="ws-aside-hint">{tool.result.text}</p>
          </WsSection>
        )}
      </WsAside>
    </>
  );
}
