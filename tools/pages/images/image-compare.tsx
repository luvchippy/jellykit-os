'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-compare';
const MAX = 1600;

function drawTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: 'left' | 'right') {
  const fs = Math.max(11, Math.round(ctx.canvas.width * 0.022));
  ctx.font = '700 ' + fs + 'px ui-sans-serif, system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 8;
  const boxW = tw + padX * 2;
  const boxH = fs + 10;
  const bx = align === 'right' ? x - boxW : x;
  ctx.fillStyle = 'rgba(10,14,30,.68)';
  ctx.fillRect(bx, y, boxW, boxH);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + boxH / 2 + 1);
}

/** Image Compare: two uploaded images with a draggable slider reveal or a pixel-difference view. */
export default function ImageComparePage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const a = tool.files[0];
  const b = tool.files[1];
  const [mode, setMode] = useState<'slider' | 'difference'>('slider');
  const [split, setSplit] = useState(50);
  const [aUrl, setAUrl] = useState('');
  const [bUrl, setBUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputARef = useRef<HTMLInputElement>(null);
  const inputBRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef(false);

  useEffect(() => {
    if (!a) { setAUrl(''); return; }
    const url = URL.createObjectURL(a);
    setAUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [a]);

  useEffect(() => {
    if (!b) { setBUrl(''); return; }
    const url = URL.createObjectURL(b);
    setBUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [b]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!a || !b) {
      setOutBlob(null);
      setBusy(false);
      setError('');
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      let bitA: ImageBitmap | null = null;
      let bitB: ImageBitmap | null = null;
      try {
        [bitA, bitB] = await Promise.all([createImageBitmap(a), createImageBitmap(b)]);
        if (!alive) return;
        const scale = Math.min(1, MAX / Math.max(bitA.width, bitA.height));
        const W = Math.max(1, Math.round(bitA.width * scale));
        const H = Math.max(1, Math.round(bitA.height * scale));
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d')!;
        ctx.clearRect(0, 0, W, H);
        if (mode === 'slider') {
          ctx.drawImage(bitA, 0, 0, W, H);
          const splitX = Math.round((W * split) / 100);
          ctx.save();
          ctx.beginPath();
          ctx.rect(splitX, 0, W - splitX, H);
          ctx.clip();
          ctx.drawImage(bitB, 0, 0, W, H);
          ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,.92)';
          ctx.fillRect(Math.max(0, splitX - 1), 0, 2, H);
          ctx.fillStyle = 'rgba(20,28,52,.85)';
          ctx.beginPath();
          ctx.arc(splitX, H / 2, Math.max(9, Math.round(W * 0.016)), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(splitX - 4, H / 2 - 4);
          ctx.lineTo(splitX - 8, H / 2);
          ctx.lineTo(splitX - 4, H / 2 + 4);
          ctx.moveTo(splitX + 4, H / 2 - 4);
          ctx.lineTo(splitX + 8, H / 2);
          ctx.lineTo(splitX + 4, H / 2 + 4);
          ctx.stroke();
          if (splitX > 44) drawTag(ctx, 'A', 10, 10, 'left');
          if (W - splitX > 44) drawTag(ctx, 'B', W - 10, 10, 'right');
        } else {
          const ca = document.createElement('canvas');
          ca.width = W;
          ca.height = H;
          const actx = ca.getContext('2d')!;
          actx.fillStyle = '#000000';
          actx.fillRect(0, 0, W, H);
          actx.drawImage(bitA, 0, 0, W, H);
          const cb = document.createElement('canvas');
          cb.width = W;
          cb.height = H;
          const bctx = cb.getContext('2d')!;
          bctx.fillStyle = '#000000';
          bctx.fillRect(0, 0, W, H);
          bctx.drawImage(bitB, 0, 0, W, H);
          const ad = actx.getImageData(0, 0, W, H).data;
          const bd = bctx.getImageData(0, 0, W, H).data;
          const out = ctx.createImageData(W, H);
          const od = out.data;
          for (let i = 0; i < od.length; i += 4) {
            od[i] = Math.abs(ad[i] - bd[i]);
            od[i + 1] = Math.abs(ad[i + 1] - bd[i + 1]);
            od[i + 2] = Math.abs(ad[i + 2] - bd[i + 2]);
            od[i + 3] = 255;
          }
          ctx.putImageData(out, 0, 0);
          drawTag(ctx, 'DIFF', 10, 10, 'left');
        }
        const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((x) => (x ? res(x) : rej(new Error('encode failed'))), 'image/png'));
        if (alive) setOutBlob(blob);
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : String(e));
          setOutBlob(null);
        }
      } finally {
        bitA?.close();
        bitB?.close();
        if (alive) setBusy(false);
      }
    }, 60);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [a, b, split, mode]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasA = Boolean(a);
  const hasBoth = Boolean(a && b);
  const customResult = outBlob ? { files: [{ name: 'compare.png', blob: outBlob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(outBlob), downloadResult: () => { if (outBlob) downloadBlob(outBlob, 'compare.png'); } };

  const pickA = (file?: File) => {
    if (!file) return;
    tool.setFiles(b ? [file, b] : [file]);
  };
  const pickB = (file?: File) => {
    if (!file) return;
    tool.setFiles(a ? [a, file] : [file]);
  };

  const locate = (clientX: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const p = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.round(Math.max(0, Math.min(100, p))));
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== 'slider') return;
    dragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    locate(e.clientX, e.currentTarget);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current) locate(e.clientX, e.currentTarget);
  };
  const stopDrag = () => { dragRef.current = false; };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : hasBoth && outBlob ? 'ok' : undefined}>
        {error ? error : hasBoth && outBlob
          ? `${mode === 'difference' ? uiText(locale, '差异视图', 'Difference') : uiText(locale, '滑块对比', 'Slider')}${mode === 'slider' ? ` · ${split}%` : ''} · ${formatBytes(outBlob.size)}`
          : hasA ? uiText(locale, '再添加一张图片即可开始对比', 'Add one more image to start comparing') : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasA ? ' ws-panes--single' : '')}>
          {!hasA ? (
            <WsPanel title={uiText(locale, '图片对比', 'Image compare')}>
              <div className="ws-drop-body ws-drop-body--hero">
                <DropZone
                  accept={tool.spec.accept ?? 'image/*'}
                  multiple
                  label={c.dropLabel}
                  hint={uiText(locale, '一次选择两张图片（A 与 B）进行比较', 'Choose two images at once (A and B) to compare')}
                  onFiles={(picked) => { if (picked.length) tool.setFiles(picked.slice(0, 2)); }}
                />
              </div>
            </WsPanel>
          ) : (
            <>
              <WsPanel
                title={uiText(locale, '对比预览', 'Comparison')}
                meta={hasBoth ? (busy ? c.running : mode === 'difference' ? uiText(locale, '差异视图', 'Difference') : `${split}%`) : undefined}
                tools={hasBoth && outBlob ? (
                  <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(outBlob, 'compare.png')}>
                    <Icon name="download" size={15} />
                  </button>
                ) : undefined}
              >
                <div className="ws-drop-body">
                  {hasBoth ? (
                    <div
                      className="tk-frame-canvas"
                      style={{ flex: 1, minHeight: 0, padding: 12, overflow: 'hidden', cursor: mode === 'slider' ? 'ew-resize' : 'default', touchAction: 'none', userSelect: 'none' }}
                      onPointerDown={onDown}
                      onPointerMove={onMove}
                      onPointerUp={stopDrag}
                      onPointerCancel={stopDrag}
                    >
                      <canvas ref={canvasRef} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 10, boxShadow: 'var(--sh)', display: 'block' }} />
                    </div>
                  ) : (
                    <>
                      <DropZone
                        accept={tool.spec.accept ?? 'image/*'}
                        label={uiText(locale, '选择第二张图片 (B)', 'Choose the second image (B)')}
                        hint={uiText(locale, '第一张已就绪，再选一张即可对比', 'The first image is ready — add one more to compare')}
                        onFiles={(picked) => { if (picked[0]) tool.setFiles([a!, picked[0]]); }}
                      />
                      {aUrl ? <div className="ws-preview-fill"><img src={aUrl} alt={a?.name ?? ''} /></div> : null}
                    </>
                  )}
                </div>
              </WsPanel>
              <WsPanel title={uiText(locale, '图片 A / B', 'Images A & B')} meta={hasBoth ? '2' : '1'}>
                <div className="ws-drop-body">
                  {[
                    { key: 'A', file: a, url: aUrl, pick: pickA, ref: inputARef },
                    { key: 'B', file: b, url: bUrl, pick: pickB, ref: inputBRef },
                  ].map((slot) => (
                    <div key={slot.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)' }}>
                      <div style={{ width: 66, height: 48, flex: 'none', borderRadius: 8, overflow: 'hidden', background: 'var(--field)', display: 'grid', placeItems: 'center', border: '1px solid var(--edge)' }}>
                        {slot.url ? <img src={slot.url} alt={slot.file?.name ?? slot.key} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <span className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>{slot.key}</span>}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 12.5 }}>{slot.key} · {slot.file ? slot.file.name : uiText(locale, '未选择', 'Not selected')}</div>
                        <div className="hint" style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>{slot.file ? formatBytes(slot.file.size) : uiText(locale, '点击右侧按钮选择图片', 'Use the button to pick an image')}</div>
                      </div>
                      <button className="ws-mini-btn" type="button" onClick={() => slot.ref.current?.click()}>
                        {slot.file ? uiText(locale, '更换', 'Replace') : uiText(locale, '选择', 'Choose')}
                      </button>
                      <input
                        ref={slot.ref}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => { slot.pick(e.target.files?.[0]); e.currentTarget.value = ''; }}
                      />
                    </div>
                  ))}
                  <p className="ws-aside-hint">
                    {uiText(locale, '两张图片尺寸或比例不一致时，B 会拉伸到 A 的尺寸后逐像素对齐。对比画布最长边限制在 1600px。', 'If A and B differ in size or aspect, B is stretched to A’s dimensions for pixel-aligned comparison. The comparison canvas is capped at 1600px on its longest side.')}
                  </p>
                </div>
              </WsPanel>
            </>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '对比方式', 'Comparison mode')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '对比方式', 'Comparison mode')}>
            <button type="button" role="radio" aria-checked={mode === 'slider'} className="ws-seg-btn" data-on={mode === 'slider'} onClick={() => setMode('slider')}>{uiText(locale, '滑块对比', 'Slider')}</button>
            <button type="button" role="radio" aria-checked={mode === 'difference'} className="ws-seg-btn" data-on={mode === 'difference'} onClick={() => setMode('difference')}>{uiText(locale, '差异视图', 'Difference')}</button>
          </div>
          {mode === 'slider' && (
            <label className="ws-field" style={{ marginTop: 12 }}>
              <span className="ws-field-label">{uiText(locale, '分割位置', 'Split position')}<b>{split}%</b></span>
              <input className="ws-range" type="range" min={0} max={100} step={1} value={split} onChange={(e) => setSplit(Number(e.target.value))} />
              <small>{uiText(locale, '左侧显示 A，右侧显示 B；也可以直接在预览图上拖动。', 'Left shows A and right shows B; you can also drag directly on the preview.')}</small>
            </label>
          )}
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {mode === 'difference'
              ? uiText(locale, '差异视图逐像素计算 |A − B|：相同区域为黑色，不同的区域越亮差异越大。', 'Difference view computes |A − B| per pixel: identical areas are black, larger differences are brighter.')
              : uiText(locale, '滑块视图把两张图按同一位置对齐，用一条可拖动分割线同时显示 A 和 B。', 'Slider view aligns both images and reveals A and B across a draggable divider.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outBlob} onClick={() => { if (outBlob) downloadBlob(outBlob, 'compare.png'); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
