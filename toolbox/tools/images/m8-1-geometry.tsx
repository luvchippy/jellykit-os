import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Crop,
  Download,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw
} from 'lucide-react';
import {
  computeResizeDimensions,
  encodeCanvasToFormat,
  formatBytes,
  renderTransformedCanvas,
  replaceFileExtension
} from '../../engines/image-convert';
import { useToolShell } from '../../components/shell/ToolShell';
import {
  CHECKERBOARD_STYLE,
  ImageDropBar,
  triggerDownloadBytes,
  useSingleImageState
} from './m8-1-shared';

export type GeometryMode =
  | 'resize'
  | 'crop'
  | 'circle'
  | 'rounded'
  | 'rotate'
  | 'flip'
  | 'transform';

const CROP_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
type CropHandle = 'move' | (typeof CROP_HANDLES)[number];
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function ImageGeometryTool({
  mode,
  initialFile,
  onClearInitialFile
}: {
  mode: GeometryMode;
  initialFile?: File | null;
  onClearInitialFile?: () => void;
}) {
  const { setStatusText } = useToolShell();
  const { image, error, loadFile, loadSample, clear } = useSingleImageState(
    initialFile,
    onClearInitialFile
  );

  // Resize
  const [resizeMode, setResizeMode] = useState<'exact' | 'width' | 'height' | 'percent'>('width');
  const [targetW, setTargetW] = useState(640);
  const [targetH, setTargetH] = useState(480);
  const [scalePct, setScalePct] = useState(50);
  const [keepAspect, setKeepAspect] = useState(true);

  // Crop
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(320);
  const [cropH, setCropH] = useState(240);
  const [cropPreset, setCropPreset] = useState<'custom' | '1:1' | '4:3' | '16:9'>('custom');
  // Live values while a crop handle is being dragged; committed on pointer up so
  // the canvas render/encode effect only runs once per drag.
  const [dragCrop, setDragCrop] = useState<CropBox | null>(null);
  const cropImgRef = useRef<HTMLImageElement>(null);
  const dragResultRef = useRef<CropBox | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    dragCleanupRef.current?.();
  }, []);

  // Rotate & Flip
  const [rotateDeg, setRotateDeg] = useState(mode === 'rotate' ? 90 : 0);
  const [flipH, setFlipH] = useState(mode === 'flip');
  const [flipV, setFlipV] = useState(false);

  // Corners
  const [cornerRadius, setCornerRadius] = useState(36);
  const [transparentBg, setTransparentBg] = useState(true);
  const [bgColor, setBgColor] = useState('#ffffff');

  // Export format
  const [outFormat, setOutFormat] = useState<'png' | 'jpg' | 'webp' | 'avif'>(
    mode === 'circle' || mode === 'rounded' ? 'png' : 'png'
  );

  const [rendered, setRendered] = useState<{
    width: number;
    height: number;
    bytes: Uint8Array;
    mime: string;
    actualFormat: string;
    previewUrl: string;
  } | null>(null);

  useEffect(() => {
    setRotateDeg(mode === 'rotate' ? 90 : 0);
    setFlipH(mode === 'flip');
    setFlipV(false);
    setOutFormat('png');
  }, [mode]);

  useEffect(() => {
    if (!image) return;
    setDragCrop(null);
    dragResultRef.current = null;
    setTargetW(Math.max(1, Math.round(image.width / 2)));
    setTargetH(Math.max(1, Math.round(image.height / 2)));
    if (mode === 'circle') {
      const side = Math.min(image.width, image.height);
      setCropX(Math.round((image.width - side) / 2));
      setCropY(Math.round((image.height - side) / 2));
      setCropW(side);
      setCropH(side);
    } else {
      const marginX = Math.round(image.width * 0.1);
      const marginY = Math.round(image.height * 0.1);
      setCropX(mode === 'crop' ? marginX : 0);
      setCropY(mode === 'crop' ? marginY : 0);
      setCropW(mode === 'crop' ? Math.max(1, image.width - marginX * 2) : image.width);
      setCropH(mode === 'crop' ? Math.max(1, image.height - marginY * 2) : image.height);
    }
  }, [image, mode]);

  const applyAspectPreset = (preset: 'custom' | '1:1' | '4:3' | '16:9') => {
    setCropPreset(preset);
    if (!image || preset === 'custom') return;
    const ratio = preset === '1:1' ? 1 : preset === '4:3' ? 4 / 3 : 16 / 9;
    let w = image.width;
    let h = Math.round(w / ratio);
    if (h > image.height) {
      h = image.height;
      w = Math.round(h * ratio);
    }
    setCropX(Math.round((image.width - w) / 2));
    setCropY(Math.round((image.height - h) / 2));
    setCropW(w);
    setCropH(h);
  };

  useEffect(() => {
    if (!image) {
      setRendered(null);
      return;
    }
    let active = true;

    const useCrop = mode === 'crop' || mode === 'circle' || mode === 'transform';
    const cropSpec = useCrop ? { x: cropX, y: cropY, width: cropW, height: cropH } : null;

    const useResize = mode === 'resize' || mode === 'transform';
    const resizeSpec = useResize
      ? computeResizeDimensions(cropSpec ? cropSpec.width : image.width, cropSpec ? cropSpec.height : image.height, {
          mode: resizeMode,
          width: targetW,
          height: targetH,
          percent: scalePct,
          keepAspect
        })
      : null;

    const outCanvas = renderTransformedCanvas(image.canvas, {
      crop: cropSpec,
      resize: resizeSpec,
      rotateDeg: mode === 'rotate' || mode === 'transform' ? rotateDeg : 0,
      flipH: mode === 'flip' || mode === 'transform' ? flipH : false,
      flipV: mode === 'flip' || mode === 'transform' ? flipV : false,
      circleCrop: mode === 'circle',
      cornerRadiusPx: mode === 'rounded' ? cornerRadius : 0,
      backgroundColor:
        (mode === 'circle' || mode === 'rounded') && !transparentBg ? bgColor : null
    });

    encodeCanvasToFormat(outCanvas, {
      format: outFormat,
      quality: 0.92,
      backgroundColor: bgColor
    }).then((encoded) => {
      if (!active) return;
      const blob = new Blob([new Uint8Array(encoded.bytes)], { type: encoded.mime });
      const previewUrl = URL.createObjectURL(blob);
      setRendered((prev) => {
        if (prev?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(prev.previewUrl);
        return {
          width: outCanvas.width,
          height: outCanvas.height,
          bytes: encoded.bytes,
          mime: encoded.mime,
          actualFormat: encoded.actualFormat,
          previewUrl
        };
      });
      setStatusText(
        `Output: ${outCanvas.width}×${outCanvas.height} · ${formatBytes(encoded.bytes.length)} (${encoded.actualFormat.toUpperCase()})`
      );
    });

    return () => {
      active = false;
    };
  }, [
    image,
    mode,
    resizeMode,
    targetW,
    targetH,
    scalePct,
    keepAspect,
    cropX,
    cropY,
    cropW,
    cropH,
    rotateDeg,
    flipH,
    flipV,
    cornerRadius,
    transparentBg,
    bgColor,
    outFormat,
    setStatusText
  ]);

  const shown: CropBox = dragCrop ?? { x: cropX, y: cropY, w: cropW, h: cropH };
  const safeX = image ? clamp(shown.x, 0, image.width - 1) : 0;
  const safeY = image ? clamp(shown.y, 0, image.height - 1) : 0;
  const safeW = image ? clamp(shown.w, 1, image.width - safeX) : 1;
  const safeH = image ? clamp(shown.h, 1, image.height - safeY) : 1;

  const startCropDrag = (handle: CropHandle) => (ev: ReactPointerEvent<HTMLElement>) => {
    if (!image || !cropImgRef.current) return;
    ev.preventDefault();
    ev.stopPropagation();
    const firstRect = cropImgRef.current.getBoundingClientRect();
    if (firstRect.width <= 0 || firstRect.height <= 0) return;
    const originX = ((ev.clientX - firstRect.left) / firstRect.width) * image.width;
    const originY = ((ev.clientY - firstRect.top) / firstRect.height) * image.height;
    const start = { x: cropX, y: cropY, w: cropW, h: cropH };
    const min = 1;

    const move = (e: PointerEvent) => {
      const img = cropImgRef.current;
      if (!img) return;
      const rect = img.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = ((e.clientX - rect.left) / rect.width) * image.width - originX;
      const dy = ((e.clientY - rect.top) / rect.height) * image.height - originY;
      let nx = start.x;
      let ny = start.y;
      let nw = start.w;
      let nh = start.h;

      if (handle === 'move') {
        nx = Math.round(clamp(start.x + dx, 0, image.width - start.w));
        ny = Math.round(clamp(start.y + dy, 0, image.height - start.h));
      } else {
        let left = start.x;
        let top = start.y;
        let right = start.x + start.w;
        let bottom = start.y + start.h;
        if (handle.includes('w')) left = clamp(start.x + dx, 0, right - min);
        if (handle.includes('e')) right = clamp(start.x + start.w + dx, left + min, image.width);
        if (handle.includes('n')) top = clamp(start.y + dy, 0, bottom - min);
        if (handle.includes('s')) bottom = clamp(start.y + start.h + dy, top + min, image.height);
        nx = Math.round(clamp(left, 0, image.width - min));
        ny = Math.round(clamp(top, 0, image.height - min));
        nw = clamp(Math.round(right - left), min, image.width - nx);
        nh = clamp(Math.round(bottom - top), min, image.height - ny);
      }

      dragResultRef.current = { x: nx, y: ny, w: nw, h: nh };
      setDragCrop(dragResultRef.current);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      if (dragCleanupRef.current === cleanup) dragCleanupRef.current = null;
      const next = dragResultRef.current;
      dragResultRef.current = null;
      setDragCrop(null);
      if (next) {
        setCropPreset('custom');
        setCropX(next.x);
        setCropY(next.y);
        setCropW(next.w);
        setCropH(next.h);
      }
    };

    dragCleanupRef.current?.();
    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <ImageDropBar
        onFiles={(files) => {
          if (files[0]) void loadFile(files[0]);
        }}
        onLoadSample={() => void loadSample('png')}
        fileSummary={image ? `${image.file.name} · ${image.width}×${image.height}` : null}
        onClear={() => {
          clear();
          setRendered(null);
        }}
      />

      <div className="p-4 jk-surface flex flex-wrap items-center gap-3">
        {(mode === 'resize' || mode === 'transform') && (
          <>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold">
              <span>Resize:</span>
              <select
                aria-label="Resize mode"
                value={resizeMode}
                onChange={(e) => setResizeMode(e.target.value as typeof resizeMode)}
                className="jk-select py-1 text-xs"
              >
                <option value="width">By Width</option>
                <option value="height">By Height</option>
                <option value="percent">Percentage %</option>
                <option value="exact">Exact px</option>
              </select>
            </label>
            {(resizeMode === 'width' || resizeMode === 'exact') && (
              <label className="inline-flex items-center gap-1 text-xs font-bold">
                <span>W:</span>
                <input
                  type="number"
                  aria-label="Target width"
                  min={1}
                  value={targetW}
                  onChange={(e) => setTargetW(Math.max(1, Number(e.target.value) || 1))}
                  className="jk-input py-1 px-2 text-xs w-20 font-mono-jk"
                />
              </label>
            )}
            {(resizeMode === 'height' || (resizeMode === 'exact' && !keepAspect)) && (
              <label className="inline-flex items-center gap-1 text-xs font-bold">
                <span>H:</span>
                <input
                  type="number"
                  aria-label="Target height"
                  min={1}
                  value={targetH}
                  onChange={(e) => setTargetH(Math.max(1, Number(e.target.value) || 1))}
                  className="jk-input py-1 px-2 text-xs w-20 font-mono-jk"
                />
              </label>
            )}
            {resizeMode === 'percent' && (
              <label className="inline-flex items-center gap-1 text-xs font-bold">
                <span>Scale %:</span>
                <input
                  type="number"
                  aria-label="Scale percentage"
                  min={1}
                  max={400}
                  value={scalePct}
                  onChange={(e) => setScalePct(Math.max(1, Number(e.target.value) || 50))}
                  className="jk-input py-1 px-2 text-xs w-20 font-mono-jk"
                />
              </label>
            )}
            {resizeMode === 'exact' && (
              <label className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAspect}
                  onChange={(e) => setKeepAspect(e.target.checked)}
                />
                <span>Keep aspect</span>
              </label>
            )}
          </>
        )}

        {(mode === 'crop' || mode === 'circle' || mode === 'transform') && (
          <>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold">
              <Crop className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Crop:</span>
            </span>
            {mode !== 'circle' && (
              <select
                aria-label="Crop aspect preset"
                value={cropPreset}
                onChange={(e) => applyAspectPreset(e.target.value as typeof cropPreset)}
                className="jk-select py-1 text-xs"
              >
                <option value="custom">Custom</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:3">4:3</option>
                <option value="16:9">16:9</option>
              </select>
            )}
            <label className="inline-flex items-center gap-1 text-xs font-bold">
              <span>Origin X (px)</span>
              <input
                type="number"
                aria-label="Crop origin X in pixels"
                min={0}
                value={cropX}
                onChange={(e) => {
                  setCropPreset('custom');
                  const v = Math.max(0, Math.round(Number(e.target.value) || 0));
                  setCropX(image ? clamp(v, 0, Math.max(0, image.width - cropW)) : v);
                }}
                className="jk-input py-1 px-1.5 text-xs w-20 font-mono-jk"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-xs font-bold">
              <span>Origin Y (px)</span>
              <input
                type="number"
                aria-label="Crop origin Y in pixels"
                min={0}
                value={cropY}
                onChange={(e) => {
                  setCropPreset('custom');
                  const v = Math.max(0, Math.round(Number(e.target.value) || 0));
                  setCropY(image ? clamp(v, 0, Math.max(0, image.height - cropH)) : v);
                }}
                className="jk-input py-1 px-1.5 text-xs w-20 font-mono-jk"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-xs font-bold">
              <span>Crop W (px)</span>
              <input
                type="number"
                aria-label="Crop width in pixels"
                min={1}
                value={cropW}
                onChange={(e) => {
                  setCropPreset('custom');
                  const v = Math.max(1, Math.round(Number(e.target.value) || 1));
                  setCropW(image ? clamp(v, 1, Math.max(1, image.width - cropX)) : v);
                }}
                className="jk-input py-1 px-1.5 text-xs w-20 font-mono-jk"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-xs font-bold">
              <span>Crop H (px)</span>
              <input
                type="number"
                aria-label="Crop height in pixels"
                min={1}
                value={cropH}
                onChange={(e) => {
                  setCropPreset('custom');
                  const v = Math.max(1, Math.round(Number(e.target.value) || 1));
                  setCropH(image ? clamp(v, 1, Math.max(1, image.height - cropY)) : v);
                }}
                className="jk-input py-1 px-1.5 text-xs w-20 font-mono-jk"
              />
            </label>
          </>
        )}

        {(mode === 'rotate' || mode === 'transform') && (
          <>
            <button
              type="button"
              onClick={() => setRotateDeg((d) => (d - 90 + 360) % 360)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[var(--surface)] jk-tactile-sm cursor-pointer"
              style={{ borderRadius: 'var(--radius-sm)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>-90°</span>
            </button>
            <button
              type="button"
              onClick={() => setRotateDeg((d) => (d + 90) % 360)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[var(--surface)] jk-tactile-sm cursor-pointer"
              style={{ borderRadius: 'var(--radius-sm)' }}
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+90°</span>
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold">
              <span>Angle: {rotateDeg}°</span>
              <input
                type="range"
                aria-label="Rotation angle"
                min={-180}
                max={180}
                value={rotateDeg > 180 ? rotateDeg - 360 : rotateDeg}
                onChange={(e) => setRotateDeg(Number(e.target.value))}
              />
            </label>
          </>
        )}

        {(mode === 'flip' || mode === 'transform') && (
          <>
            <button
              type="button"
              onClick={() => setFlipH((v) => !v)}
              aria-pressed={flipH}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold jk-tactile-sm cursor-pointer ${
                flipH ? 'bg-[var(--accent-yellow)] text-[#111111]' : 'bg-[var(--surface)]'
              }`}
              style={{ borderRadius: 'var(--radius-sm)' }}
            >
              <FlipHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Flip Horizontal</span>
            </button>
            <button
              type="button"
              onClick={() => setFlipV((v) => !v)}
              aria-pressed={flipV}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold jk-tactile-sm cursor-pointer ${
                flipV ? 'bg-[var(--accent-yellow)] text-[#111111]' : 'bg-[var(--surface)]'
              }`}
              style={{ borderRadius: 'var(--radius-sm)' }}
            >
              <FlipVertical className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Flip Vertical</span>
            </button>
          </>
        )}

        {mode === 'rounded' && (
          <label className="inline-flex items-center gap-2 text-xs font-bold">
            <span>Corner Radius: {cornerRadius}px</span>
            <input
              type="range"
              aria-label="Corner radius"
              min={0}
              max={160}
              value={cornerRadius}
              onChange={(e) => setCornerRadius(Number(e.target.value))}
            />
          </label>
        )}

        {(mode === 'circle' || mode === 'rounded') && (
          <>
            <label className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={transparentBg}
                onChange={(e) => setTransparentBg(e.target.checked)}
              />
              <span>Transparent corners</span>
            </label>
            {!transparentBg && (
              <input
                type="color"
                aria-label="Corner background color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-8 h-7 border border-[var(--ink)] rounded cursor-pointer"
              />
            )}
          </>
        )}

        <label className="inline-flex items-center gap-1.5 text-xs font-bold">
          <span>Format:</span>
          <select
            aria-label="Export format"
            value={outFormat}
            onChange={(e) => setOutFormat(e.target.value as typeof outFormat)}
            className="jk-select py-1 text-xs"
          >
            <option value="png">PNG</option>
            <option value="webp">WebP</option>
            <option value="jpg">JPG</option>
            <option value="avif">AVIF</option>
          </select>
        </label>

        {rendered && image && (
          <button
            type="button"
            onClick={() =>
              triggerDownloadBytes(
                rendered.bytes,
                replaceFileExtension(`${image.file.name.replace(/\.[^.]+$/, '')}-${mode}`, rendered.actualFormat),
                rendered.mime
              )
            }
            className="ms-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-[var(--accent-mint)] text-[#111111] jk-tactile-sm cursor-pointer"
            style={{ borderRadius: 'var(--radius-sm)' }}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download ({rendered.width}×{rendered.height})</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-[var(--accent-coral)] text-[#111111] font-bold text-xs rounded border-2 border-[#111111]">
          {error}
        </div>
      )}

      {mode === 'crop' && image && (
        <div data-testid="crop-interactive" className="jk-surface p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-jk text-xs font-bold">
            <span>Interactive crop</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <span>Original (before crop) W × H:</span>{' '}
                <b>{`${image.width} × ${image.height} px`}</b>
              </span>
              <span>
                <span>Cropped (after crop) X × Y:</span>{' '}
                <b>{`${safeW} × ${safeH} px`}</b>
              </span>
            </span>
          </div>
          <div className="flex items-center justify-center">
            <div className="jk-crop-stage">
              <img ref={cropImgRef} src={image.previewUrl} alt="Original image with crop area" draggable={false} />
              {/* The area outside the crop frame is dimmed (never hidden); the inside stays normal. */}
              <div className="jk-crop-dim" style={{ left: 0, top: 0, width: '100%', height: `${(safeY / image.height) * 100}%` }} />
              <div className="jk-crop-dim" style={{ left: 0, top: `${((safeY + safeH) / image.height) * 100}%`, width: '100%', bottom: 0 }} />
              <div className="jk-crop-dim" style={{ left: 0, top: `${(safeY / image.height) * 100}%`, width: `${(safeX / image.width) * 100}%`, height: `${(safeH / image.height) * 100}%` }} />
              <div className="jk-crop-dim" style={{ left: `${((safeX + safeW) / image.width) * 100}%`, top: `${(safeY / image.height) * 100}%`, right: 0, height: `${(safeH / image.height) * 100}%` }} />
              <div
                className="jk-crop-box"
                role="group"
                aria-label="Crop selection: drag inside to move, drag the handles to resize"
                style={{
                  left: `${(safeX / image.width) * 100}%`,
                  top: `${(safeY / image.height) * 100}%`,
                  width: `${(safeW / image.width) * 100}%`,
                  height: `${(safeH / image.height) * 100}%`
                }}
                onPointerDown={startCropDrag('move')}
              >
                {CROP_HANDLES.map((handle) => (
                  <span
                    key={handle}
                    className={`jk-crop-handle jk-crop-handle--${handle}`}
                    onPointerDown={startCropDrag(handle)}
                  />
                ))}
                <span className="jk-crop-label">{`X ${safeX} · Y ${safeY} · W ${safeW} · H ${safeH} px`}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted" style={{ margin: 0 }}>
            Drag inside the frame to move it, or drag the corner / edge handles to stretch it. The area outside the frame is dimmed, not hidden.
          </p>
        </div>
      )}

      <div data-testid="geometry-preview" className="jk-surface p-4 space-y-2">
        <div className="flex items-center justify-between font-mono-jk text-xs font-bold">
          <span>LIVE TRANSFORM PREVIEW</span>
          <span>
            {rendered
              ? `Cropped X × Y: ${rendered.width} × ${rendered.height} px · ${rendered.actualFormat.toUpperCase()} · ${formatBytes(rendered.bytes.length)}`
              : 'Waiting for image'}
          </span>
        </div>
        <div
          className="min-h-[280px] flex items-center justify-center rounded border-2 border-[var(--ink)] p-3 overflow-hidden"
          style={CHECKERBOARD_STYLE}
        >
          {rendered ? (
            <img
              src={rendered.previewUrl}
              alt="Transformed output preview"
              className="max-h-80 max-w-full object-contain"
            />
          ) : (
            <span className="text-xs font-semibold text-[var(--ink-3)]">
              Upload an image or click Load Sample Image to preview &amp; export
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
