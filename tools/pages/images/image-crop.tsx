'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-crop';
const RATIOS: [string, number, number][] = [['1:1', 1, 1], ['4:3', 4, 3], ['16:9', 16, 9], ['3:4', 3, 4], ['9:16', 9, 16]];
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif' };
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
type Handle = 'move' | (typeof HANDLES)[number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toInt = (v: unknown, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : fallback;
};

/**
 * Image Cropper.
 * Crop fields are explicit about their meaning: width / height / x / y are all in
 * pixels; "before crop" is the original W × H and "after crop" is the exported
 * X × Y. The crop frame on the preview can be moved and resized by dragging, the
 * area outside it is dimmed (never hidden), and the export format is selectable.
 */
export default function ImageCropPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragCleanup = useRef<(() => void) | null>(null);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const rawW = toInt(tool.opts.width, 800);
  const rawH = toInt(tool.opts.height, 800);
  const rawX = toInt(tool.opts.x, 0);
  const rawY = toInt(tool.opts.y, 0);

  useEffect(() => () => { dragCleanup.current?.(); }, []);

  useEffect(() => {
    if (!file) { setSrcUrl(''); setDims(null); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) return;
    let alive = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { if (alive) setDims({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { if (alive) setDims(null); URL.revokeObjectURL(url); };
    img.src = url;
    return () => { alive = false; URL.revokeObjectURL(url); };
  }, [file]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);

  // W × H = the original image (before cropping); X × Y = the cropped result.
  const cw = dims ? Math.min(dims.w, Math.max(8, rawW)) : Math.max(8, rawW);
  const ch = dims ? Math.min(dims.h, Math.max(8, rawH)) : Math.max(8, rawH);
  const cx = dims ? clamp(rawX, 0, Math.max(0, dims.w - cw)) : Math.max(0, rawX);
  const cy = dims ? clamp(rawY, 0, Math.max(0, dims.h - ch)) : Math.max(0, rawY);

  const format = String(tool.opts.format ?? 'png');
  const requestedMime = MIME[format] ?? 'image/png';
  const fallback = Boolean(outFile && outFile.blob.type && outFile.blob.type !== requestedMime);

  const applyRatio = (rw: number, rh: number) => {
    if (!dims) return;
    const target = rw / rh;
    const source = dims.w / dims.h;
    let nw = dims.w;
    let nh = dims.h;
    if (source > target) nw = Math.round(dims.h * target);
    else nh = Math.round(dims.w / target);
    nw = Math.max(8, nw);
    nh = Math.max(8, nh);
    tool.setOpt('width', nw);
    tool.setOpt('height', nh);
    tool.setOpt('x', Math.round((dims.w - nw) / 2));
    tool.setOpt('y', Math.round((dims.h - nh) / 2));
  };

  const selectWholeImage = () => {
    if (!dims) return;
    tool.setOpt('x', 0);
    tool.setOpt('y', 0);
    tool.setOpt('width', dims.w);
    tool.setOpt('height', dims.h);
  };

  const startDrag = (handle: Handle) => (ev: ReactPointerEvent<HTMLElement>) => {
    if (!dims || !imgRef.current) return;
    ev.preventDefault();
    ev.stopPropagation();
    const startRect = imgRef.current.getBoundingClientRect();
    if (startRect.width <= 0 || startRect.height <= 0) return;
    const originX = ((ev.clientX - startRect.left) / startRect.width) * dims.w;
    const originY = ((ev.clientY - startRect.top) / startRect.height) * dims.h;
    const start = { x: cx, y: cy, w: cw, h: ch };
    let last = { x: start.x, y: start.y, w: start.w, h: start.h };
    const min = 8;

    const move = (e: PointerEvent) => {
      const img = imgRef.current;
      if (!img) return;
      const rect = img.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = ((e.clientX - rect.left) / rect.width) * dims.w - originX;
      const dy = ((e.clientY - rect.top) / rect.height) * dims.h - originY;
      let nx = start.x;
      let ny = start.y;
      let nw = start.w;
      let nh = start.h;

      if (handle === 'move') {
        nx = Math.round(clamp(start.x + dx, 0, dims.w - start.w));
        ny = Math.round(clamp(start.y + dy, 0, dims.h - start.h));
      } else {
        let left = start.x;
        let top = start.y;
        let right = start.x + start.w;
        let bottom = start.y + start.h;
        if (handle.includes('w')) left = clamp(start.x + dx, 0, right - min);
        if (handle.includes('e')) right = clamp(start.x + start.w + dx, left + min, dims.w);
        if (handle.includes('n')) top = clamp(start.y + dy, 0, bottom - min);
        if (handle.includes('s')) bottom = clamp(start.y + start.h + dy, top + min, dims.h);
        nx = Math.round(clamp(left, 0, dims.w - min));
        ny = Math.round(clamp(top, 0, dims.h - min));
        nw = clamp(Math.round(right - left), min, dims.w - nx);
        nh = clamp(Math.round(bottom - top), min, dims.h - ny);
      }

      if (nx === last.x && ny === last.y && nw === last.w && nh === last.h) return;
      last = { x: nx, y: ny, w: nw, h: nh };
      tool.setOpt('x', nx);
      tool.setOpt('y', ny);
      tool.setOpt('width', nw);
      tool.setOpt('height', nh);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      if (dragCleanup.current === cleanup) dragCleanup.current = null;
    };
    dragCleanup.current?.();
    dragCleanup.current = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const fieldHintW = uiText(locale, '裁剪后的宽度（像素）', 'Width after cropping, in pixels');
  const fieldHintH = uiText(locale, '裁剪后的高度（像素）', 'Height after cropping, in pixels');
  const fieldHintX = uiText(locale, '裁剪框左上角的横向位置（像素）', 'Horizontal position of the crop box top-left, in pixels');
  const fieldHintY = uiText(locale, '裁剪框左上角的纵向位置（像素）', 'Vertical position of the crop box top-left, in pixels');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : fallback ? 'warn' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile
          ? fallback
            ? uiText(locale, '当前浏览器无法编码所选格式，已回退为：', 'This browser cannot encode the selected format; output fell back to: ') + (outFile.blob.type || 'PNG')
            : `${outFile.name} · ${cw}×${ch} px · ${formatBytes(outFile.blob.size)}`
          : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={dims ? `${dims.w}×${dims.h} px` : hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? (
                <div className="ws-preview-fill">
                  <div className="crop-stage">
                    <img ref={imgRef} src={srcUrl} alt={file?.name ?? ''} draggable={false} />
                    {dims ? (
                      <>
                        {/* Everything outside the crop box is dimmed (still visible), the inside stays normal. */}
                        <div className="crop-dim" style={{ left: 0, top: 0, width: '100%', height: `${(cy / dims.h) * 100}%` }} />
                        <div className="crop-dim" style={{ left: 0, top: `${((cy + ch) / dims.h) * 100}%`, width: '100%', bottom: 0 }} />
                        <div className="crop-dim" style={{ left: 0, top: `${(cy / dims.h) * 100}%`, width: `${(cx / dims.w) * 100}%`, height: `${(ch / dims.h) * 100}%` }} />
                        <div className="crop-dim" style={{ left: `${((cx + cw) / dims.w) * 100}%`, top: `${(cy / dims.h) * 100}%`, right: 0, height: `${(ch / dims.h) * 100}%` }} />
                        <div
                          className="crop-box"
                          role="group"
                          aria-label={uiText(locale, '裁剪框：拖动内部移动，拖动边角调整大小', 'Crop box: drag inside to move, drag the handles to resize')}
                          style={{
                            left: `${(cx / dims.w) * 100}%`,
                            top: `${(cy / dims.h) * 100}%`,
                            width: `${(cw / dims.w) * 100}%`,
                            height: `${(ch / dims.h) * 100}%`,
                          }}
                          onPointerDown={startDrag('move')}
                        >
                          {HANDLES.map((h) => (
                            <span key={h} className={`crop-handle crop-handle--${h}`} onPointerDown={startDrag(h)} />
                          ))}
                          <span className="crop-label">{cw} × {ch} px</span>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={outFile ? `${cw}×${ch} px` : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? title} /></div></div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '尺寸读数（像素）', 'Size readout (px)')}>
          <div className="crop-readout" aria-live="polite">
            <div>
              <span>{uiText(locale, '裁剪前（原图）W × H', 'Before crop (original) W × H')}</span>
              <b>{dims ? `${dims.w} × ${dims.h} px` : '—'}</b>
            </div>
            <div>
              <span>{uiText(locale, '裁剪后（导出）X × Y', 'After crop (export) X × Y')}</span>
              <b>{`${cw} × ${ch} px`}</b>
            </div>
            <div>
              <span>{uiText(locale, '裁剪起点', 'Crop origin')}</span>
              <b>{`X ${cx} px · Y ${cy} px`}</b>
            </div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '裁剪区域', 'Crop area')}>
          <div className="ws-seg ws-seg--wrap" role="group" aria-label={uiText(locale, '常用宽高比', 'Aspect presets')}>
            <button type="button" className="ws-seg-btn" disabled={!dims} onClick={selectWholeImage}>{uiText(locale, '整张图片', 'Whole image')}</button>
            {RATIOS.map(([label, rw, rh]) => (
              <button key={label} type="button" className="ws-seg-btn" disabled={!dims} onClick={() => applyRatio(rw, rh)}>{label}</button>
            ))}
          </div>
          <div className="ws-fields" style={{ marginTop: 12 }}>
            <FieldControl tool={tool} locale={locale} name="width" label={uiText(locale, '裁剪宽度 (px)', 'Crop width (px)')} hint={fieldHintW} />
            <FieldControl tool={tool} locale={locale} name="height" label={uiText(locale, '裁剪高度 (px)', 'Crop height (px)')} hint={fieldHintH} />
            <FieldControl tool={tool} locale={locale} name="x" label={uiText(locale, '裁剪起点 X (px)', 'Crop origin X (px)')} hint={fieldHintX} />
            <FieldControl tool={tool} locale={locale} name="y" label={uiText(locale, '裁剪起点 Y (px)', 'Crop origin Y (px)')} hint={fieldHintY} />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(
              locale,
              '直接在预览图上拖动裁剪框：拖内部移动，拖四角或四边的小方块拉伸；数值均以像素为单位，左上角为原点 (0, 0)。裁剪框外会调暗表示不在裁剪范围内，但不会被遮住。',
              'Drag the crop frame on the preview: drag inside to move, drag the corner or edge handles to resize. All values are in pixels with the top-left corner as (0, 0). The area outside the frame is dimmed, not hidden.',
            )}
          </p>
        </WsSection>
        <WsSection title={uiText(locale, '导出', 'Export')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="format" label={uiText(locale, '导出格式', 'Export format')} />
            <FieldControl tool={tool} locale={locale} name="quality" label={uiText(locale, '导出质量', 'Export quality')} />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(
              locale,
              '支持 PNG、JPEG、WebP、AVIF；JPEG / WebP / AVIF 使用「导出质量」，PNG 为无损格式。',
              'Supports PNG, JPEG, WebP and AVIF; JPEG / WebP / AVIF use the quality slider, PNG is lossless.',
            )}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
