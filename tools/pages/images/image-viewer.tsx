'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const clampZoom = (z: number) => Math.min(8, Math.max(0.25, Math.round(z * 100) / 100));

/** Image Viewer: zoom, pan and flip through images with the keyboard, mouse wheel or drag. */
export default function ImageViewerPage({ locale }: PageProps) {
  const tool = useTool('image-viewer');
  const c = wsCopy(locale);
  const [urls, setUrls] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const count = tool.files.length;
  const safeIndex = count ? Math.min(index, count - 1) : 0;
  const current = tool.files[safeIndex];

  useEffect(() => {
    const next = tool.files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [tool.files]);

  useEffect(() => {
    setIndex((i) => (i >= count ? 0 : i));
  }, [count]);

  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };
  const goTo = (next: number) => {
    if (!count) return;
    setIndex((next + count) % count);
    resetView();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (!count) return;
      const key = e.key;
      if (key === '+' || key === '=') { e.preventDefault(); setZoom((z) => clampZoom(z * 1.25)); }
      else if (key === '-' || key === '_') { e.preventDefault(); setZoom((z) => clampZoom(z / 1.25)); }
      else if (key === '0' || key === 'f' || key === 'F') { e.preventDefault(); setZoom(1); setPan({ x: 0, y: 0 }); }
      else if (key === 'ArrowLeft') { e.preventDefault(); setIndex((i) => { const base = Math.min(i, count - 1); return (base - 1 + count) % count; }); setZoom(1); setPan({ x: 0, y: 0 }); }
      else if (key === 'ArrowRight') { e.preventDefault(); setIndex((i) => { const base = Math.min(i, count - 1); return (base + 1) % count; }); setZoom(1); setPan({ x: 0, y: 0 }); }
      else if (key === 'w' || key === 'W' || key === 'ArrowUp') { e.preventDefault(); setPan((p) => ({ ...p, y: p.y + 40 })); }
      else if (key === 's' || key === 'S' || key === 'ArrowDown') { e.preventDefault(); setPan((p) => ({ ...p, y: p.y - 40 })); }
      else if (key === 'a' || key === 'A') { e.preventDefault(); setPan((p) => ({ ...p, x: p.x + 40 })); }
      else if (key === 'd' || key === 'D') { e.preventDefault(); setPan((p) => ({ ...p, x: p.x - 40 })); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!count) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoom((z) => clampZoom(z * factor));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [count]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-viewer')!, locale);
  const hasFiles = count > 0;
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked.length) tool.addFiles(picked); };
  const download = () => { if (current) downloadBlob(current, current.name); };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    setPan({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) });
  };
  const onPointerUp = () => { dragRef.current = null; };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={hasFiles} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!current} onClick={download}>
          <Icon name="download" size={14} />{uiText(locale, '下载当前原图', 'Download current')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : current ? 'ok' : undefined}>
        {tool.error ? tool.error : current ? `${safeIndex + 1} / ${count} · ${current.name} · ${Math.round(zoom * 100)}%` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        {!hasFiles ? (
          <div className="ws-panes ws-panes--single">
            <WsPanel title={uiText(locale, '选择图片', 'Choose images')}>
              <div className="ws-drop-body ws-drop-body--hero">
                <DropZone accept={accept} multiple label={c.dropLabel} hint={uiText(locale, '可一次拖入多张图片，用方向键翻阅', 'Drop several images and flip through them with the arrow keys')} onFiles={pick} />
              </div>
            </WsPanel>
          </div>
        ) : (
          <div className="ws-panes">
            <WsPanel
              title={uiText(locale, '图片列表', 'Images')}
              meta={`${count}`}
              tools={(
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setIndex(0); resetView(); }}>
                  <Icon name="trash" size={15} />
                </button>
              )}
            >
              <div className="ws-drop-body">
                <div className="ws-filelist">
                  {tool.files.map((f, i) => (
                    <button
                      key={f.name + i}
                      type="button"
                      className="ws-file-row"
                      data-on={i === safeIndex}
                      style={{ width: '100%', textAlign: 'start', borderColor: i === safeIndex ? 'var(--accent)' : undefined, background: i === safeIndex ? 'color-mix(in srgb, var(--accent) 8%, var(--surface))' : undefined, cursor: 'pointer' }}
                      onClick={() => { setIndex(i); resetView(); }}
                    >
                      <span className="ws-file-name">
                        {urls[i] ? <img src={urls[i]} alt={f.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flex: 'none' }} /> : <Icon name="image" size={14} />}
                        {f.name}
                      </span>
                      <span className="hint">{formatBytes(f.size)}</span>
                    </button>
                  ))}
                </div>
                <div className="ws-inline-drop">
                  <DropZone accept={accept} multiple label={uiText(locale, '继续添加图片', 'Add more images')} hint={c.dropHint} onFiles={pick} />
                </div>
              </div>
            </WsPanel>
            <WsPanel
              title={title}
              meta={`${Math.round(zoom * 100)}%`}
              tools={current ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              <div
                ref={stageRef}
                className="tk-frame-canvas"
                style={{ flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative', cursor: zoom > 1 ? 'grab' : 'default', touchAction: 'none', padding: 16 }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onDoubleClick={resetView}
              >
                {urls[safeIndex] && (
                  <img
                    src={urls[safeIndex]}
                    alt={current?.name ?? title}
                    draggable={false}
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: 'center center', maxWidth: '100%', maxHeight: '100%', transition: 'none', userSelect: 'none', boxShadow: zoom > 1 ? 'var(--sh-lg)' : undefined, borderRadius: 8 }}
                  />
                )}
              </div>
              <div className="tk-toolbar" style={{ flex: 'none', padding: '8px 12px', borderTop: '1px solid var(--edge)' }}>
                <button className="btn ws-download-btn" type="button" title={uiText(locale, '上一张', 'Previous')} aria-label={uiText(locale, '上一张', 'Previous')} onClick={() => goTo(safeIndex - 1)}>‹</button>
                <button className="btn ws-download-btn" type="button" title={uiText(locale, '下一张', 'Next')} aria-label={uiText(locale, '下一张', 'Next')} onClick={() => goTo(safeIndex + 1)}>›</button>
                <span className="ws-panel-meta">{safeIndex + 1} / {count}</span>
                <span className="tk-toolbar-end" />
                <button className="btn ws-download-btn" type="button" title={uiText(locale, '缩小', 'Zoom out')} aria-label={uiText(locale, '缩小', 'Zoom out')} onClick={() => setZoom((z) => clampZoom(z / 1.25))}>−</button>
                <span className="mono" style={{ fontSize: 12 }}>{Math.round(zoom * 100)}%</span>
                <button className="btn ws-download-btn" type="button" title={uiText(locale, '放大', 'Zoom in')} aria-label={uiText(locale, '放大', 'Zoom in')} onClick={() => setZoom((z) => clampZoom(z * 1.25))}>+</button>
                <button className="btn ws-download-btn" type="button" onClick={resetView}>{uiText(locale, '重置', 'Fit')}</button>
              </div>
            </WsPanel>
          </div>
        )}
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '键盘与鼠标', 'Keyboard & mouse')}>
          <p className="ws-aside-hint">{uiText(locale, '+ / − 缩放，方向键 ← → 翻阅，W A S D 或 ↑ ↓ 平移，0 / F 重置；也可以滚轮缩放、按住拖动、双击复位。', '+ / − zoom, ← → flip, W A S D or ↑ ↓ pan, 0 / F reset. Mouse wheel zooms, drag pans, double-click resets.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '图片信息', 'Image info')}>
          {tool.result?.text ? (
            <pre className="tk-pre" style={{ fontSize: 11, padding: 0, background: 'transparent' }}>{tool.result.text}</pre>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, '选择图片后显示尺寸与类型。', 'Dimensions and type appear after choosing an image.')}</p>
          )}
        </WsSection>
        {current && (
          <WsSection title={uiText(locale, '当前文件', 'Current file')}>
            <div className="ws-fields">
              <ResultRow label={uiText(locale, '名称', 'Name')} value={current.name} />
              <ResultRow label={uiText(locale, '体积', 'Size')} value={formatBytes(current.size)} />
            </div>
          </WsSection>
        )}
      </WsAside>
    </>
  );
}
