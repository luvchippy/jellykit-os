'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Fmt = 'png' | 'jpg' | 'webp' | 'svg';
interface Out { blob: Blob; name: string; w: number; h: number; svg: string }

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function svgSource(w: number, h: number, text: string, bg: string, fg: string): string {
  const fs = Math.max(10, Math.round(Math.min(w, h) * 0.09));
  const label = escapeXml(text || `${w} × ${h}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" fill="${fg}" font-family="ui-sans-serif, system-ui, sans-serif" font-weight="700" font-size="${fs}" text-anchor="middle" dominant-baseline="central">${label}</text></svg>`;
}

async function renderRaster(w: number, h: number, text: string, bg: string, fg: string, type: string): Promise<Blob> {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const label = text || `${w} × ${h}`;
  let fs = Math.max(10, Math.round(Math.min(w, h) * 0.09));
  ctx.font = `700 ${fs}px ui-sans-serif, system-ui, sans-serif`;
  while (fs > 8 && ctx.measureText(label).width > w * 0.9) {
    fs -= 1;
    ctx.font = `700 ${fs}px ui-sans-serif, system-ui, sans-serif`;
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2);
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), type, 0.92));
}

/** Placeholder Image Generator: no upload needed — width, height, text and colours render live as PNG, JPG, WebP or SVG. */
export default function PlaceholderImagePage({ locale }: PageProps) {
  const tool = useTool('placeholder-image', { auto: false });
  const c = wsCopy(locale);
  const [fmt, setFmt] = useState<Fmt>('png');
  const [out, setOut] = useState<Out | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const width = Math.max(16, Math.min(4000, Number(tool.opts.width) || 1200));
  const height = Math.max(16, Math.min(4000, Number(tool.opts.height) || 630));
  const content = typeof tool.opts.content === 'string' ? tool.opts.content : '';
  const background = typeof tool.opts.background === 'string' ? tool.opts.background : '#dfe7ff';
  const color = typeof tool.opts.color === 'string' ? tool.opts.color : '#1b2a6b';

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    setBusy(true); setError('');
    const timer = window.setTimeout(async () => {
      try {
        let next: Out;
        if (fmt === 'svg') {
          const svg = svgSource(width, height, content, background, color);
          next = { blob: new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), name: `placeholder-${width}x${height}.svg`, w: width, h: height, svg };
        } else {
          const mime = fmt === 'png' ? 'image/png' : fmt === 'jpg' ? 'image/jpeg' : 'image/webp';
          const blob = await renderRaster(width, height, content, background, color, mime);
          next = { blob, name: `placeholder-${width}x${height}.${fmt}`, w: width, h: height, svg: '' };
        }
        if (alive) setOut(next);
      } catch (e) {
        if (alive) { setError(e instanceof Error ? e.message : String(e)); setOut(null); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tool.spec, fmt, width, height, content, background, color]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('placeholder-image')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const copySvg = async () => {
    if (!out?.svg) return;
    const ok = await copyText(out.svg);
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : busy ? c.running : out ? `${out.name} · ${out.w} × ${out.h} · ${formatBytes(out.blob.size)}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={uiText(locale, '占位图预览', 'Placeholder preview')}
            meta={out ? `${out.w} × ${out.h} · ${formatBytes(out.blob.size)}` : busy ? c.running : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            {outUrl ? (
              <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                <img src={outUrl} alt={title} style={{ maxWidth: '100%', maxHeight: '58vh', borderRadius: 12, boxShadow: 'var(--sh)', border: '1px solid var(--edge)' }} />
              </div>
            ) : (
              <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文件格式', 'Format')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '文件格式', 'Format')}>
            {(['png', 'jpg', 'webp', 'svg'] as Fmt[]).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={fmt === f} className="ws-seg-btn" data-on={fmt === f} onClick={() => setFmt(f)}>{f.toUpperCase()}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '尺寸与文字', 'Size & text')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="height" />
            <FieldControl tool={tool} locale={locale} name="content" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="background" />
            <FieldControl tool={tool} locale={locale} name="color" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '该工具无需上传文件：引擎把占位图定义成了文件输入，这里直接按字段实时生成 PNG / JPG / WebP / SVG。', 'No upload needed: the engine spec wrongly declared a file input for this generator, so the page renders PNG, JPG, WebP or SVG live from the fields.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
          {fmt === 'svg' && (
            <button className="btn ws-btn-full" type="button" disabled={!out?.svg} onClick={() => void copySvg()}>
              <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : uiText(locale, '复制 SVG 源码', 'Copy SVG source')}
            </button>
          )}
          <button className="btn ws-btn-full" type="button" onClick={() => tool.reset()}>
            <Icon name="close" size={14} />{c.reset}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
