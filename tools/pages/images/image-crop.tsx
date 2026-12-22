'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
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

/** Image Cropper: numeric crop fields in the rail plus a crop-rectangle overlay on the original. */
export default function ImageCropPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const width = Number(tool.opts.width ?? 800);
  const height = Number(tool.opts.height ?? 800);
  const x = Number(tool.opts.x ?? 0);
  const y = Number(tool.opts.y ?? 0);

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

  const cw = dims ? Math.min(dims.w, Math.max(8, width)) : Math.max(8, width);
  const ch = dims ? Math.min(dims.h, Math.max(8, height)) : Math.max(8, height);
  const cx = dims ? Math.max(0, Math.min(dims.w - cw, x)) : Math.max(0, x);
  const cy = dims ? Math.max(0, Math.min(dims.h - ch, y)) : Math.max(0, y);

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

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile
          ? `${outFile.name} · ${cw}×${ch} px · ${formatBytes(outFile.blob.size)}`
          : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={dims ? `${dims.w}×${dims.h}` : hasFile ? formatBytes(file!.size) : undefined}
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
                  <div style={{ position: 'relative', display: 'inline-flex', maxWidth: '100%', maxHeight: '100%' }}>
                    <img src={srcUrl} alt={file?.name ?? ''} style={{ maxWidth: '100%', maxHeight: '54vh', display: 'block' }} />
                    {dims ? (
                      <div
                        aria-hidden
                        style={{
                          position: 'absolute',
                          left: `${(cx / dims.w) * 100}%`,
                          top: `${(cy / dims.h) * 100}%`,
                          width: `${(cw / dims.w) * 100}%`,
                          height: `${(ch / dims.h) * 100}%`,
                          border: '2px dashed #fff',
                          boxShadow: '0 0 0 9999px rgba(8,12,28,.45), 0 0 0 1px rgba(0,0,0,.55) inset',
                          borderRadius: 4,
                          pointerEvents: 'none',
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={outFile ? `${cw}×${ch}` : tool.busy ? c.running : undefined}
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
        <WsSection title={uiText(locale, '裁剪区域', 'Crop area')}>
          <div className="ws-seg ws-seg--wrap" role="group" aria-label={uiText(locale, '常用宽高比', 'Aspect presets')}>
            {RATIOS.map(([label, rw, rh]) => (
              <button key={label} type="button" className="ws-seg-btn" disabled={!dims} onClick={() => applyRatio(rw, rh)}>{label}</button>
            ))}
          </div>
          <div className="ws-fields" style={{ marginTop: 12 }}>
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="height" />
            <FieldControl tool={tool} locale={locale} name="x" />
            <FieldControl tool={tool} locale={locale} name="y" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {dims
              ? uiText(locale, '原图尺寸见标题；超出范围的值会自动夹紧到图片边界内。', 'See the original dimensions in the header; out-of-range values are clamped to the image bounds.')
              : uiText(locale, '宽、高和起点坐标均以像素为单位，左上角为 0,0。', 'Width, height and origin are in pixels with 0,0 at the top-left corner.')}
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
