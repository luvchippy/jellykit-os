'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpRight, Brush, Circle, Copy, Crop, Download, Eraser, Eye, EyeOff, FlipHorizontal2, FlipVertical2,
  Frame as FrameIcon, ImagePlus, Layers, Maximize, Minus, MousePointer2, Plus, Redo2, RotateCcw, RotateCw, Save, SlidersHorizontal,
  Sparkles, Square, Type, Undo2, Trash2,
} from 'lucide-react';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { WorkspaceStatus, WorkspaceActions } from '@/components/Workspace';
import {
  ADJUST_GROUPS, DEFAULT_ADJUST, DEFAULT_FRAME, DEFAULT_GEOMETRY, FILTERS, FONT_STACKS, LAYER_TYPE_LABEL,
  createLayer, cropRect, frameInsets, outputSize, renderPhotoDoc, transformedSize,
  type AdjustKey, type DrawingLayer, type Frame, type Geometry, type ImageLayer, type LineLayer, type PhotoDoc, type PhotoLayer, type ShapeLayer, type TextLayer,
} from '@/lib/ops/photo-editor';
import styles from './PhotoEditor.module.css';

type Mode = 'select' | 'crop' | 'adjust' | 'filters' | 'text' | 'rect' | 'ellipse' | 'arrow' | 'line' | 'brush' | 'eraser' | 'frame' | 'layers';
type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

const RAIL: { mode: Mode; icon: typeof Crop; zh: string; en: string; key?: string; dividerBefore?: boolean }[] = [
  { mode: 'select', icon: MousePointer2, zh: '选择与移动', en: 'Select & move', key: 'v' },
  { mode: 'crop', icon: Crop, zh: '裁剪、旋转与透视', en: 'Crop, rotate & perspective', key: 'c' },
  { mode: 'adjust', icon: SlidersHorizontal, zh: '调整', en: 'Adjust', dividerBefore: true },
  { mode: 'filters', icon: Sparkles, zh: '滤镜', en: 'Filters' },
  { mode: 'text', icon: Type, zh: '文字', en: 'Text', key: 't', dividerBefore: true },
  { mode: 'rect', icon: Square, zh: '矩形', en: 'Rectangle', key: 'r' },
  { mode: 'ellipse', icon: Circle, zh: '椭圆', en: 'Ellipse', key: 'o' },
  { mode: 'arrow', icon: ArrowUpRight, zh: '箭头', en: 'Arrow', key: 'a' },
  { mode: 'line', icon: Minus, zh: '直线', en: 'Line', key: 'l' },
  { mode: 'brush', icon: Brush, zh: '画笔', en: 'Brush', key: 'b' },
  { mode: 'eraser', icon: Eraser, zh: '橡皮擦', en: 'Eraser', key: 'e' },
  { mode: 'frame', icon: FrameIcon, zh: '边框与相框', en: 'Frame & border', dividerBefore: true },
  { mode: 'layers', icon: Layers, zh: '图层', en: 'Layers' },
];

const LAYER_MODES: Mode[] = ['text', 'rect', 'ellipse', 'arrow', 'line', 'brush', 'eraser'];
const ASPECTS: { label: string; zh: string; value: number | 'original' | null }[] = [
  { label: 'Free', zh: '自由', value: null },
  { label: 'Original', zh: '原始', value: 'original' },
  { label: '1:1', zh: '1:1', value: 1 },
  { label: '4:3', zh: '4:3', value: 4 / 3 },
  { label: '3:2', zh: '3:2', value: 1.5 },
  { label: '16:9', zh: '16:9', value: 16 / 9 },
  { label: '4:5', zh: '4:5', value: 0.8 },
  { label: '9:16', zh: '9:16', value: 9 / 16 },
];

interface StyleDefaults { text: TextLayer; shape: ShapeLayer; line: LineLayer; brush: DrawingLayer; }

function initDefaults(): StyleDefaults {
  return {
    text: createLayer('text') as TextLayer,
    shape: createLayer('rect') as ShapeLayer,
    line: createLayer('arrow') as LineLayer,
    brush: createLayer('drawing') as DrawingLayer,
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), type, quality);
  });
}

function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }

function openProjectsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('jellykit-photo-projects', 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('projects')) req.result.createObjectStore('projects', { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB unavailable'));
  });
}

export function PhotoEditor({ locale }: { locale: Locale }) {
  const L = useCallback((zh: string, en: string) => uiText(locale, zh, en), [locale]);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PhotoDoc | null>(null);
  const [mode, setMode] = useState<Mode>('adjust');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hist, setHist] = useState<PhotoDoc[]>([]);
  const [future, setFuture] = useState<PhotoDoc[]>([]);
  const [defaults, setDefaults] = useState<StyleDefaults>(initDefaults);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewSize, setPreviewSize] = useState({ w: 0, h: 0 });
  const [cropDraft, setCropDraft] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [aspect, setAspect] = useState<number | 'original' | null>(null);
  const [filterThumbs, setFilterThumbs] = useState<Record<string, string>>({});
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [exportQuality, setExportQuality] = useState(92);
  const [drag, setDrag] = useState<
    | { kind: 'move'; id: string; ox: number; oy: number }
    | { kind: 'shape'; id: string; startX: number; startY: number }
    | { kind: 'crop'; startX: number; startY: number }
    | { kind: 'brush'; id: string }
    | { kind: 'erase' }
    | null
  >(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);
  const layerFileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const assetsRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const needFitRef = useRef(true);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const [assetsVersion, setAssetsVersion] = useState(0);

  const selectedLayer = useMemo(() => doc?.layers.find((l) => l.id === selectedId) ?? null, [doc, selectedId]);
  const activeLayerMode: import('@/lib/ops/photo-editor').LayerType | null = selectedLayer ? selectedLayer.type : mode === 'eraser' ? 'drawing' : mode === 'brush' ? 'drawing' : (LAYER_MODES.includes(mode) ? (mode as import('@/lib/ops/photo-editor').LayerType) : null);

  const pushUndo = useCallback((current: PhotoDoc) => {
    setHist((h) => [...h.slice(-29), JSON.parse(JSON.stringify(current)) as PhotoDoc]);
    setFuture([]);
  }, []);

  const commit = useCallback((next: PhotoDoc) => {
    setNotice('');
    setDoc((prev) => {
      if (prev) pushUndo(prev);
      return next;
    });
  }, [pushUndo]);

  const patchDoc = useCallback((updater: (d: PhotoDoc) => PhotoDoc) => {
    setDoc((prev) => (prev ? updater(prev) : prev));
  }, []);

  const undo = useCallback(() => {
    setHist((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setDoc((cur) => { if (cur) setFuture((f) => [JSON.parse(JSON.stringify(cur)) as PhotoDoc, ...f].slice(0, 30)); return prev; });
      return h.slice(0, -1);
    });
    setNotice('');
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setDoc((cur) => { if (cur) setHist((h) => [...h.slice(-29), JSON.parse(JSON.stringify(cur)) as PhotoDoc]); return next; });
      return f.slice(1);
    });
    setNotice('');
  }, []);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|avif|gif|bmp|svg)$/i.test(file.name)) return;
    setBusy(true);
    setError('');
    setNotice('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const nextDoc: PhotoDoc = {
        name: file.name || 'photo',
        mime: file.type || 'image/png',
        size: file.size,
        source: { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height },
        geometry: { ...DEFAULT_GEOMETRY },
        adjust: { ...DEFAULT_ADJUST },
        filter: 'original',
        filterAmount: 100,
        layers: [],
        frame: { ...DEFAULT_FRAME },
      };
      assetsRef.current = new Map();
      setImage(img);
      setSourceFile(file);
      setDoc(nextDoc);
      setHist([]);
      setFuture([]);
      setSelectedId(null);
      setDefaults(initDefaults());
      setMode('adjust');
      setAspect(null);
      setCropDraft(null);
      setPreviewSize({ w: 0, h: 0 });
      needFitRef.current = true;
      setBusy(false);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setBusy(false);
      setError(L('这张图片无法打开，请换一张试试。', 'This image could not be opened. Try another one.'));
    };
    img.src = url;
  }, [L]);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file && file.type.startsWith('image/')) { event.preventDefault(); loadFile(file); return; }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFile]);

  // crop draft follows the transformed image while in crop mode
  useEffect(() => {
    if (mode !== 'crop' || !doc) return;
    const ts = transformedSize(doc.source.width, doc.source.height, doc.geometry);
    const c = doc.geometry.crop;
    setCropDraft(c ? { x: c.x * ts.w, y: c.y * ts.h, w: c.w * ts.w, h: c.h * ts.h } : { x: 0, y: 0, w: ts.w, h: ts.h });
  }, [mode, doc?.geometry.rotate, doc?.geometry.crop, doc?.source.width, doc?.source.height]);

  const fitToScreen = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const availW = Math.max(80, stage.clientWidth - 48);
    const availH = Math.max(80, stage.clientHeight - 96);
    const next = Math.min(1, availW / canvas.width, availH / canvas.height);
    setZoom(Math.max(0.05, next));
  }, []);

  // render preview whenever the document changes
  useEffect(() => {
    if (!image || !doc) return;
    const frame = window.requestAnimationFrame(() => {
      try {
        const cropMode = mode === 'crop';
        const rendered = renderPhotoDoc(image, cropMode ? { ...doc, frame: { ...DEFAULT_FRAME } } : doc, {
          maxSide: 2400,
          ignoreCrop: cropMode,
          assets: assetsRef.current,
        });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = rendered.width;
        canvas.height = rendered.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, rendered.width, rendered.height);
        ctx.drawImage(rendered, 0, 0);
        setPreviewSize({ w: rendered.width, h: rendered.height });
        if (needFitRef.current) {
          needFitRef.current = false;
          fitToScreen();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [image, doc, mode, assetsVersion, fitToScreen]);

  // filter thumbnails when the Filters panel opens
  useEffect(() => {
    if (mode !== 'filters' || !image || !doc) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      const next: Record<string, string> = {};
      for (const key of Object.keys(FILTERS)) {
        try {
          const thumb = renderPhotoDoc(image, { ...doc, filter: key, filterAmount: 100, layers: [] }, { maxSide: 96 });
          next[key] = thumb.toDataURL('image/jpeg', 0.78);
        } catch { /* skip a filter thumbnail that fails */ }
      }
      if (alive) setFilterThumbs(next);
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [mode, image, doc]);

  const updateGeometry = (patch: Partial<Geometry>, shouldCommit = true) => {
    if (!doc) return;
    const next = { ...doc, geometry: { ...doc.geometry, ...patch } };
    if (shouldCommit) commit(next); else patchDoc(() => next);
  };

  const updateAdjust = (key: AdjustKey, value: number, shouldCommit = false) => {
    if (!doc) return;
    const next = { ...doc, adjust: { ...doc.adjust, [key]: value } };
    if (shouldCommit) commit(next); else patchDoc(() => next);
  };

  const updateFilter = (filter: string) => {
    if (!doc) return;
    commit({ ...doc, filter, filterAmount: doc.filter === filter ? doc.filterAmount : 100 });
  };

  const patchLayer = (patch: Partial<PhotoLayer>, shouldCommit = true, explicitId?: string) => {
    if (!doc) return;
    const id = explicitId ?? selectedId;
    if (id) {
      const next = { ...doc, layers: doc.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as PhotoLayer) : l)) };
      if (shouldCommit) commit(next); else patchDoc(() => next);
      return;
    }
    const kind = activeLayerMode;
    if (!kind) return;
    if (kind === 'text') setDefaults((d) => ({ ...d, text: { ...d.text, ...(patch as Partial<TextLayer>) } }));
    else if (kind === 'rect' || kind === 'ellipse') setDefaults((d) => ({ ...d, shape: { ...d.shape, ...(patch as Partial<ShapeLayer>) } }));
    else if (kind === 'arrow' || kind === 'line') setDefaults((d) => ({ ...d, line: { ...d.line, ...(patch as Partial<LineLayer>) } }));
    else if (kind === 'drawing') setDefaults((d) => ({ ...d, brush: { ...d.brush, ...(patch as Partial<DrawingLayer>) } }));
  };

  const deleteLayer = (id: string) => {
    if (!doc) return;
    commit({ ...doc, layers: doc.layers.filter((l) => l.id !== id) });
    if (selectedId === id) setSelectedId(null);
  };

  const duplicateLayer = (id: string) => {
    if (!doc) return;
    const index = doc.layers.findIndex((l) => l.id === id);
    if (index < 0) return;
    const src = doc.layers[index];
    const copy = { ...JSON.parse(JSON.stringify(src)) as PhotoLayer, id: 'layer-' + Math.random().toString(36).slice(2, 10), name: src.name + ' copy' };
    const layers = [...doc.layers];
    layers.splice(index + 1, 0, copy);
    commit({ ...doc, layers });
    setSelectedId(copy.id);
  };

  const moveLayer = (id: string, delta: number) => {
    if (!doc) return;
    const index = doc.layers.findIndex((l) => l.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= doc.layers.length) return;
    const layers = [...doc.layers];
    [layers[index], layers[target]] = [layers[target], layers[index]];
    commit({ ...doc, layers });
  };

  const addImageLayer = (file: File) => {
    if (!doc) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const assetId = 'asset-' + Math.random().toString(36).slice(2, 10);
      assetsRef.current.set(assetId, img);
      const crop = cropRect(doc.source.width, doc.source.height, doc.geometry);
      const w = crop.w * 0.4;
      const h = (w * img.naturalHeight) / Math.max(1, img.naturalWidth);
      const layer: ImageLayer = {
        id: 'layer-' + Math.random().toString(36).slice(2, 10), type: 'image', name: file.name.slice(0, 40) || 'Image', visible: true, opacity: 1, rotation: 0,
        x: crop.x + (crop.w - w) / 2, y: crop.y + (crop.h - h) / 2, w, h, assetId,
      };
      commit({ ...doc, layers: [...doc.layers, layer] });
      setSelectedId(layer.id);
      setMode('select');
      setAssetsVersion((v) => v + 1);
      setNotice(L('已添加图片图层', 'Image layer added'));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError(L('无法读取这张图片。', 'That image could not be decoded.')); };
    img.src = url;
  };

  const pointerToPhoto = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !doc) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const cy = ((event.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    if (mode === 'crop') {
      const ts = transformedSize(doc.source.width, doc.source.height, doc.geometry);
      const scale = canvas.width / ts.w;
      return { x: cx / scale, y: cy / scale };
    }
    const crop = cropRect(doc.source.width, doc.source.height, doc.geometry);
    const insets = frameInsets(doc.frame, crop.w, crop.h);
    const scale = canvas.width / (crop.w + insets.left + insets.right);
    return { x: (cx - insets.left * scale) / scale, y: (cy - insets.top * scale) / scale };
  };

  const hitLayer = (x: number, y: number): PhotoLayer | null => {
    if (!doc) return null;
    for (let i = doc.layers.length - 1; i >= 0; i--) {
      const l = doc.layers[i];
      if (!l.visible) continue;
      if (l.type === 'text') {
        const w = Math.max(80, l.text.length * l.fontSize * 0.6), h = Math.max(l.fontSize, l.text.split('\n').length * l.fontSize * 1.25);
        if (x >= l.x && x <= l.x + w && y >= l.y && y <= l.y + h) return l;
      } else if (l.type === 'rect' || l.type === 'ellipse' || l.type === 'image') {
        if (x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h) return l;
      } else if (l.type === 'arrow' || l.type === 'line') {
        const minX = Math.min(l.x1, l.x2) - 10, maxX = Math.max(l.x1, l.x2) + 10, minY = Math.min(l.y1, l.y2) - 10, maxY = Math.max(l.y1, l.y2) + 10;
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) return l;
      } else if (l.type === 'drawing') {
        if (l.points.some((p) => Math.hypot(p.x - x, p.y - y) <= Math.max(8, l.width))) return l;
      }
    }
    return null;
  };

  const eraseAt = (x: number, y: number) => {
    if (!doc) return;
    const radius = defaults.brush.width;
    const layers = doc.layers.filter((l) => !(l.type === 'drawing' && l.points.some((p) => Math.hypot(p.x - x, p.y - y) <= radius)));
    if (layers.length !== doc.layers.length) patchDoc((d) => ({ ...d, layers }));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!doc || !image) return;
    const p = pointerToPhoto(event);
    if (mode === 'crop') {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDrag({ kind: 'crop', startX: p.x, startY: p.y });
      setCropDraft({ x: p.x, y: p.y, w: 0, h: 0 });
      return;
    }
    if (mode === 'select') {
      const hit = hitLayer(p.x, p.y);
      setSelectedId(hit?.id ?? null);
      if (hit) {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setDrag({ kind: 'move', id: hit.id, ox: p.x, oy: p.y });
      }
      return;
    }
    if (mode === 'text') {
      const layer: TextLayer = { ...createLayer('text') as TextLayer, ...defaults.text, id: 'layer-' + Math.random().toString(36).slice(2, 10), x: p.x, y: p.y, text: 'New text', name: 'Text' };
      commit({ ...doc, layers: [...doc.layers, layer] });
      setSelectedId(layer.id);
      window.setTimeout(() => textAreaRef.current?.focus(), 80);
      return;
    }
    if (mode === 'rect' || mode === 'ellipse') {
      const layer: ShapeLayer = { ...createLayer(mode) as ShapeLayer, ...defaults.shape, type: mode, id: 'layer-' + Math.random().toString(36).slice(2, 10), x: p.x, y: p.y, w: 0, h: 0, name: LAYER_TYPE_LABEL[mode] };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      commit({ ...doc, layers: [...doc.layers, layer] });
      setSelectedId(layer.id);
      setDrag({ kind: 'shape', id: layer.id, startX: p.x, startY: p.y });
      return;
    }
    if (mode === 'arrow' || mode === 'line') {
      const layer: LineLayer = { ...createLayer(mode) as LineLayer, ...defaults.line, type: mode, id: 'layer-' + Math.random().toString(36).slice(2, 10), x1: p.x, y1: p.y, x2: p.x, y2: p.y, name: LAYER_TYPE_LABEL[mode] };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      commit({ ...doc, layers: [...doc.layers, layer] });
      setSelectedId(layer.id);
      setDrag({ kind: 'shape', id: layer.id, startX: p.x, startY: p.y });
      return;
    }
    if (mode === 'brush') {
      const layer: DrawingLayer = { ...createLayer('drawing') as DrawingLayer, color: defaults.brush.color, width: defaults.brush.width, id: 'layer-' + Math.random().toString(36).slice(2, 10), points: [p] };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      commit({ ...doc, layers: [...doc.layers, layer] });
      setSelectedId(layer.id);
      setDrag({ kind: 'brush', id: layer.id });
      return;
    }
    if (mode === 'eraser') {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDrag({ kind: 'erase' });
      eraseAt(p.x, p.y);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag || !doc) return;
    const p = pointerToPhoto(event);
    if (drag.kind === 'move') {
      const dx = p.x - drag.ox, dy = p.y - drag.oy;
      patchDoc((d) => ({
        ...d,
        layers: d.layers.map((l) => {
          if (l.id !== drag.id) return l;
          if (l.type === 'text' || l.type === 'rect' || l.type === 'ellipse' || l.type === 'image') return { ...l, x: l.x + dx, y: l.y + dy };
          if (l.type === 'arrow' || l.type === 'line') return { ...l, x1: l.x1 + dx, y1: l.y1 + dy, x2: l.x2 + dx, y2: l.y2 + dy };
          if (l.type === 'drawing') return { ...l, points: l.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })) };
          return l;
        }),
      }));
      setDrag({ ...drag, ox: p.x, oy: p.y });
      return;
    }
    if (drag.kind === 'crop') {
      setCropDraft({ x: Math.min(drag.startX, p.x), y: Math.min(drag.startY, p.y), w: Math.abs(p.x - drag.startX), h: Math.abs(p.y - drag.startY) });
      return;
    }
    if (drag.kind === 'shape') {
      patchDoc((d) => ({
        ...d,
        layers: d.layers.map((l) => {
          if (l.id !== drag.id) return l;
          if (l.type === 'rect' || l.type === 'ellipse') return { ...l, x: Math.min(drag.startX, p.x), y: Math.min(drag.startY, p.y), w: Math.abs(p.x - drag.startX), h: Math.abs(p.y - drag.startY) };
          if (l.type === 'arrow' || l.type === 'line') return { ...l, x2: p.x, y2: p.y };
          return l;
        }),
      }));
      return;
    }
    if (drag.kind === 'brush') {
      patchDoc((d) => ({ ...d, layers: d.layers.map((l) => (l.id === drag.id && l.type === 'drawing' ? { ...l, points: [...l.points, p] } : l)) }));
      return;
    }
    if (drag.kind === 'erase') eraseAt(p.x, p.y);
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.kind === 'shape' && doc) {
      const layer = doc.layers.find((l) => l.id === drag.id);
      if (layer) {
        const tiny = layer.type === 'rect' || layer.type === 'ellipse' ? layer.w < 4 || layer.h < 4 : (layer.type === 'arrow' || layer.type === 'line') ? Math.hypot(layer.x2 - layer.x1, layer.y2 - layer.y1) < 4 : false;
        if (tiny) { patchDoc((d) => ({ ...d, layers: d.layers.filter((l) => l.id !== drag.id) })); setSelectedId(null); }
        else setMode('select');
      }
    }
    setDrag(null);
  };

  const applyCrop = () => {
    if (!doc || !cropDraft) { setMode('adjust'); return; }
    const ts = transformedSize(doc.source.width, doc.source.height, doc.geometry);
    if (cropDraft.w < 2 || cropDraft.h < 2) { setMode('adjust'); return; }
    commit({ ...doc, geometry: { ...doc.geometry, crop: { x: cropDraft.x / ts.w, y: cropDraft.y / ts.h, w: cropDraft.w / ts.w, h: cropDraft.h / ts.h } } });
    setMode('adjust');
  };

  const pickAspect = (value: number | 'original' | null) => {
    setAspect(value);
    if (!doc || value === null) return;
    const ts = transformedSize(doc.source.width, doc.source.height, doc.geometry);
    const ratio = value === 'original' ? doc.source.width / doc.source.height : value;
    let w = ts.w, h = w / ratio;
    if (h > ts.h) { h = ts.h; w = h * ratio; }
    setCropDraft({ x: (ts.w - w) / 2, y: (ts.h - h) / 2, w, h });
  };

  const removeImage = () => {
    setImage(null);
    setSourceFile(null);
    setDoc(null);
    setHist([]);
    setFuture([]);
    setSelectedId(null);
    setPreviewSize({ w: 0, h: 0 });
    setError('');
    setNotice('');
    assetsRef.current = new Map();
  };

  const saveProject = async () => {
    if (!doc || !sourceFile) return;
    try {
      const db = await openProjectsDb();
      const tx = db.transaction('projects', 'readwrite');
      tx.objectStore('projects').put({ id: 'photo-editor-current', name: doc.name, doc, source: sourceFile, createdAt: Date.now() });
      await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error ?? new Error('save failed')); });
      db.close();
      setNotice(L('已保存到这台设备的浏览器中', 'Saved in this browser'));
    } catch (err) {
      setError(err instanceof Error ? err.message : L('保存失败', 'Could not save'));
    }
  };

  const runExport = async () => {
    if (!image || !doc) return;
    setBusy(true);
    setError('');
    try {
      const rendered = renderPhotoDoc(image, doc, { assets: assetsRef.current });
      let finalCanvas = rendered;
      if (exportFormat === 'image/jpeg') {
        const c = document.createElement('canvas');
        c.width = rendered.width; c.height = rendered.height;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(rendered, 0, 0);
        finalCanvas = c;
      }
      const blob = await canvasToBlob(finalCanvas, exportFormat, exportQuality / 100);
      const ext = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';
      downloadBlob(blob, doc.name.replace(/\.[^.]+$/, '') + '-edited.' + ext);
      setExportOpen(false);
      setNotice(`${L('已导出', 'Exported')} · ${finalCanvas.width}×${finalCanvas.height} · ${formatBytes(blob.size)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : L('导出失败', 'Export failed'));
    } finally {
      setBusy(false);
    }
  };

  // keyboard shortcuts
  useEffect(() => {
    if (!doc) return;
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return; }
      if (meta && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); return; }
      if (meta && event.key.toLowerCase() === 's') { event.preventDefault(); void saveProject(); return; }
      if (meta && event.key.toLowerCase() === '0') { event.preventDefault(); fitToScreen(); return; }
      if (meta && event.key.toLowerCase() === 'e') { event.preventDefault(); setExportOpen(true); return; }
      if (event.key === 'Escape') { if (mode === 'crop') setMode('adjust'); else setSelectedId(null); return; }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) { event.preventDefault(); deleteLayer(selectedId); return; }
      const def = RAIL.find((item) => item.key === event.key.toLowerCase());
      if (def) { event.preventDefault(); setMode(def.mode); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------------- before upload ----------------
  if (!image || !doc) {
    return (
      <>
        <WorkspaceStatus>{busy ? L('正在打开图片…', 'Opening image…') : L('打开一张图片开始编辑', 'Open an image to start editing')}</WorkspaceStatus>
        <div className={styles.empty} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) loadFile(f); }}>
          <div className={styles.drop}>
            <span className={styles.dropIcon} aria-hidden><Brush size={26} /></span>
            <h2 className={styles.dropTitle}>{L('拖入要编辑的照片', 'Drop a photo to edit')}</h2>
            <p className={styles.dropHint}>{L('支持 JPEG、PNG、WebP、AVIF、GIF，也可直接粘贴截图（Ctrl+V）', 'JPEG, PNG, WebP, AVIF, GIF, or paste a screenshot (Ctrl+V)')}</p>
            <div className={styles.dropActions}>
              <button className="btn btn-primary" type="button" onClick={() => fileRef.current?.click()}>{L('选择文件', 'Choose file')}</button>
              <span className={styles.dropNote}>{L('文件不会离开本设备', 'Your files stay on this device')}</span>
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <input ref={fileRef} type="file" accept="image/*,.heic,.avif" className={styles.hidden} onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }} />
          </div>
        </div>
      </>
    );
  }

  // ---------------- after upload ----------------
  const crop = cropRect(doc.source.width, doc.source.height, doc.geometry);
  const output = outputSize(doc);
  const ts = transformedSize(doc.source.width, doc.source.height, doc.geometry);
  const activeRail = RAIL.find((item) => item.mode === mode);
  const panelTitle = L(activeRail?.zh ?? '调整', activeRail?.en ?? 'Adjust');

  const renderPanel = () => {
    if (mode === 'crop') {
      return (
        <>
          <PanelSection title={L('宽高比', 'Aspect ratio')}>
            <div className={styles.grid4}>
              {ASPECTS.map((item) => (
                <button key={item.label} type="button" className={styles.segBtn} data-active={aspect === item.value} onClick={() => pickAspect(item.value)}>{L(item.zh, item.label)}</button>
              ))}
            </div>
          </PanelSection>
          <PanelSection title={L('旋转与翻转', 'Rotate & flip')}>
            <div className={styles.iconRow}>
              <button type="button" className={styles.iconBtn} title={L('向左旋转 90°', 'Rotate left 90°')} aria-label={L('向左旋转 90°', 'Rotate left 90°')} onClick={() => updateGeometry({ rotate: (((doc.geometry.rotate - 90) % 360) + 360) % 360, crop: null })}><RotateCcw size={16} /></button>
              <button type="button" className={styles.iconBtn} title={L('向右旋转 90°', 'Rotate right 90°')} aria-label={L('向右旋转 90°', 'Rotate right 90°')} onClick={() => updateGeometry({ rotate: (doc.geometry.rotate + 90) % 360, crop: null })}><RotateCw size={16} /></button>
              <button type="button" className={styles.iconBtn} data-active={doc.geometry.flipH} title={L('水平翻转', 'Flip horizontal')} aria-label={L('水平翻转', 'Flip horizontal')} onClick={() => updateGeometry({ flipH: !doc.geometry.flipH })}><FlipHorizontal2 size={16} /></button>
              <button type="button" className={styles.iconBtn} data-active={doc.geometry.flipV} title={L('垂直翻转', 'Flip vertical')} aria-label={L('垂直翻转', 'Flip vertical')} onClick={() => updateGeometry({ flipV: !doc.geometry.flipV })}><FlipVertical2 size={16} /></button>
            </div>
            <RangeField label={L('校正', 'Straighten')} value={doc.geometry.straighten} min={-45} max={45} step={0.5} display={`${doc.geometry.straighten}°`} onChange={(v) => updateGeometry({ straighten: v }, false)} onCommit={() => doc && commit({ ...doc })} />
          </PanelSection>
          <PanelSection title={L('透视', 'Perspective')}>
            <RangeField label={L('垂直', 'Vertical')} value={doc.geometry.perspectiveY} min={-100} max={100} display={String(doc.geometry.perspectiveY)} onChange={(v) => updateGeometry({ perspectiveY: v }, false)} onCommit={() => doc && commit({ ...doc })} />
            <RangeField label={L('水平', 'Horizontal')} value={doc.geometry.perspectiveX} min={-100} max={100} display={String(doc.geometry.perspectiveX)} onChange={(v) => updateGeometry({ perspectiveX: v }, false)} onCommit={() => doc && commit({ ...doc })} />
          </PanelSection>
          <PanelSection>
            <div className={styles.twoCol}>
              <button type="button" className="btn" onClick={() => { updateGeometry({ ...DEFAULT_GEOMETRY }); setAspect(null); }}>
                {L('重置', 'Reset')}
              </button>
              <button type="button" className="btn btn-primary" onClick={applyCrop}>{L('完成', 'Done')}</button>
            </div>
            <p className={styles.hintText}>{L('拖动画布设置裁剪区域，按住空格可平移。', 'Drag on the canvas to crop. Hold Space to pan.')}</p>
          </PanelSection>
        </>
      );
    }
    if (mode === 'adjust') {
      const dirty = Object.values(doc.adjust).some((v) => v !== 0);
      return (
        <>
          {ADJUST_GROUPS.map((group, gi) => (
            <PanelSection key={group.title} title={L(group.title === 'Light' ? '光线' : group.title === 'Color' ? '色彩' : group.title === 'Detail' ? '细节' : '效果', group.title)} actions={gi === 0 && dirty ? <button type="button" className={styles.textBtn} onClick={() => commit({ ...doc, adjust: { ...DEFAULT_ADJUST } })}>{L('全部重置', 'Reset all')}</button> : undefined}>
              {group.keys.map(([key, label, min, max]) => (
                <RangeField key={key} label={L(({ Exposure: '曝光', Brightness: '亮度', Contrast: '对比度', Highlights: '高光', Shadows: '阴影', Saturation: '饱和度', Vibrance: '自然饱和度', Temperature: '色温', Tint: '色调', Sharpness: '锐化', Blur: '模糊', Vignette: '暗角', Grain: '颗粒' } as Record<string, string>)[label] ?? label, label)} value={doc.adjust[key]} min={min} max={max} display={(doc.adjust[key] > 0 && min < 0 ? '+' : '') + doc.adjust[key]} onChange={(v) => updateAdjust(key, v, false)} onCommit={() => doc && commit({ ...doc })} onReset={() => commit({ ...doc, adjust: { ...doc.adjust, [key]: 0 } })} />
              ))}
            </PanelSection>
          ))}
          <p className={styles.hintText}>{L('双击标签可重置该滑杆。所有编辑都是非破坏性的。', 'Double-click a label to reset it. Edits are non-destructive.')}</p>
        </>
      );
    }
    if (mode === 'filters') {
      return (
        <>
          <PanelSection title={L('滤镜', 'Filters')}>
            <div className={styles.grid3}>
              {Object.entries(FILTERS).map(([key, def]) => (
                <button key={key} type="button" className={styles.filterTile} data-active={doc.filter === key} onClick={() => updateFilter(key)}>
                  <span className={styles.filterThumb}>{filterThumbs[key] ? <img src={filterThumbs[key]} alt="" /> : null}</span>
                  <span>{L(({ Original: '原图', Cinematic: '电影', Warm: '暖色', Cool: '冷色', Vintage: '复古', Noir: '黑白', Fade: '褪色', Dramatic: '戏剧', Mono: '单色', Sepia: '棕褐', Film: '胶片', Matte: '哑光' } as Record<string, string>)[def.name] ?? def.name, def.name)}</span>
                </button>
              ))}
            </div>
          </PanelSection>
          {doc.filter !== 'original' && (
            <PanelSection title={L('强度', 'Intensity')}>
              <RangeField label={L('强度', 'Intensity')} value={doc.filterAmount} min={0} max={100} display={`${doc.filterAmount}%`} onChange={(v) => patchDoc((d) => ({ ...d, filterAmount: v }))} onCommit={() => doc && commit({ ...doc })} />
            </PanelSection>
          )}
        </>
      );
    }
    if (mode === 'frame') {
      const f = doc.frame;
      const setFrame = (patch: Partial<Frame>, shouldCommit = true) => { const next = { ...doc, frame: { ...doc.frame, ...patch } }; if (shouldCommit) commit(next); else patchDoc(() => next); };
      return (
        <>
          <PanelSection title={L('边框与相框', 'Frame & border')} actions={(f.style !== 'none' || f.radius) ? <button type="button" className={styles.textBtn} onClick={() => commit({ ...doc, frame: { ...DEFAULT_FRAME } })}>{L('重置', 'Reset')}</button> : undefined}>
            <Seg value={f.style} options={[{ value: 'none', label: L('无', 'None') }, { value: 'border', label: L('边框', 'Border') }, { value: 'polaroid', label: L('拍立得', 'Polaroid') }]} onChange={(v) => setFrame({ style: v as Frame['style'] })} />
            {f.style !== 'none' && (
              <>
                <ColorField label={L('颜色', 'Color')} value={f.color} onChange={(v) => setFrame({ color: v }, false)} />
                <RangeField label={L('宽度', 'Width')} value={f.width} min={1} max={25} display={`${f.width}%`} onChange={(v) => setFrame({ width: v }, false)} onCommit={() => setFrame({}, true)} />
              </>
            )}
            <RangeField label={L('圆角', 'Corner radius')} value={f.radius} min={0} max={50} display={`${f.radius}%`} onChange={(v) => setFrame({ radius: v }, false)} onCommit={() => setFrame({}, true)} />
          </PanelSection>
        </>
      );
    }

    // layer modes + select + layers
    const showProps = activeLayerMode !== null;
    return (
      <>
        {showProps && renderLayerProps()}
        <LayersList />
      </>
    );
  };

  const renderLayerProps = () => {
    if (!activeLayerMode) return null;
    const isText = activeLayerMode === 'text';
    const isShape = activeLayerMode === 'rect' || activeLayerMode === 'ellipse';
    const isLine = activeLayerMode === 'arrow' || activeLayerMode === 'line';
    const isBrush = activeLayerMode === 'drawing';
    const selectedText = selectedLayer?.type === 'text' ? selectedLayer : null;
    const selectedShape = selectedLayer && (selectedLayer.type === 'rect' || selectedLayer.type === 'ellipse') ? selectedLayer : null;
    const selectedLine = selectedLayer && (selectedLayer.type === 'arrow' || selectedLayer.type === 'line') ? selectedLayer : null;
    const typeLabel = L(LAYER_TYPE_LABEL[activeLayerMode], LAYER_TYPE_LABEL[activeLayerMode]);
    const title = selectedLayer ? (selectedLayer.name === LAYER_TYPE_LABEL[selectedLayer.type] ? typeLabel : typeLabel + ' · ' + selectedLayer.name) : L('新建' + LAYER_TYPE_LABEL[activeLayerMode], 'New ' + LAYER_TYPE_LABEL[activeLayerMode].toLowerCase());
    return (
      <PanelSection title={title}>
        {isText && (
          <>
            {selectedText && (
              <textarea ref={textAreaRef} className={styles.textarea} rows={3} aria-label={L('文字内容', 'Text content')} value={selectedText.text} onChange={(e) => patchLayer({ text: e.target.value }, false)} onBlur={() => doc && commit({ ...doc })} />
            )}
            <label className={styles.field}><span>{L('字体', 'Font')}</span>
              <select className={styles.select} value={selectedText?.fontFamily ?? defaults.text.fontFamily} onChange={(e) => patchLayer({ fontFamily: e.target.value })}>
                {FONT_STACKS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
              </select>
            </label>
            <div className={styles.twoCol}>
              {selectedText && (
                <label className={styles.field}><span>{L('字号', 'Size')}</span><input className={styles.input} type="number" min={4} max={2000} value={selectedText.fontSize} onChange={(e) => patchLayer({ fontSize: clamp(Number(e.target.value) || 4, 4, 2000) })} /></label>
              )}
              <label className={styles.field}><span>{L('字重', 'Weight')}</span>
                <select className={styles.select} value={String(selectedText?.fontWeight ?? defaults.text.fontWeight)} onChange={(e) => patchLayer({ fontWeight: Number(e.target.value) })}>
                  <option value="400">Regular</option><option value="600">Semibold</option><option value="700">Bold</option><option value="800">Heavy</option>
                </select>
              </label>
            </div>
            <ColorField label={L('颜色', 'Color')} value={selectedText?.color ?? defaults.text.color} onChange={(v) => patchLayer({ color: v })} />
            <Seg value={selectedText?.align ?? defaults.text.align} options={[{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }]} onChange={(v) => patchLayer({ align: v as TextLayer['align'] })} />
            <div className={styles.checkRow}>
              <CheckField label={L('斜体', 'Italic')} checked={selectedText?.italic ?? defaults.text.italic} onChange={(v) => patchLayer({ italic: v })} />
              <CheckField label={L('阴影', 'Shadow')} checked={selectedText?.shadow ?? defaults.text.shadow} onChange={(v) => patchLayer({ shadow: v })} />
            </div>
            <ColorToggleField label={L('背景', 'Background')} value={selectedText ? selectedText.background : defaults.text.background} fallback="#000000" onChange={(v) => patchLayer({ background: v })} />
            <ColorToggleField label={L('描边', 'Outline')} value={selectedText ? selectedText.stroke : defaults.text.stroke} fallback="#000000" onChange={(v) => patchLayer({ stroke: v })} />
          </>
        )}
        {isShape && (
          <>
            <ColorToggleField label={L('填充', 'Fill')} value={selectedShape ? selectedShape.fill : defaults.shape.fill} fallback="#7b9cff" onChange={(v) => patchLayer({ fill: v })} />
            <ColorToggleField label={L('描边', 'Stroke')} value={selectedShape ? selectedShape.stroke : defaults.shape.stroke} fallback="#ff4d4f" onChange={(v) => patchLayer({ stroke: v })} />
            <RangeField label={L('描边宽度', 'Stroke width')} value={selectedShape?.strokeWidth ?? defaults.shape.strokeWidth} min={1} max={80} display={String(selectedShape?.strokeWidth ?? defaults.shape.strokeWidth)} onChange={(v) => patchLayer({ strokeWidth: v }, false)} onCommit={() => doc && commit({ ...doc })} />
            {activeLayerMode === 'rect' && <RangeField label={L('圆角', 'Corner radius')} value={selectedShape?.radius ?? defaults.shape.radius} min={0} max={200} display={String(selectedShape?.radius ?? defaults.shape.radius)} onChange={(v) => patchLayer({ radius: v }, false)} onCommit={() => doc && commit({ ...doc })} />}
          </>
        )}
        {isLine && (
          <>
            <ColorField label={L('颜色', 'Color')} value={selectedLine?.color ?? defaults.line.color} onChange={(v) => patchLayer({ color: v })} />
            <RangeField label={L('宽度', 'Width')} value={selectedLine?.width ?? defaults.line.width} min={1} max={80} display={String(selectedLine?.width ?? defaults.line.width)} onChange={(v) => patchLayer({ width: v }, false)} onCommit={() => doc && commit({ ...doc })} />
          </>
        )}
        {isBrush && (
          <>
            <ColorField label={L('画笔颜色', 'Brush color')} value={selectedLayer?.type === 'drawing' ? selectedLayer.color : defaults.brush.color} onChange={(v) => patchLayer({ color: v })} />
            <RangeField label={L('画笔大小', 'Brush size')} value={selectedLayer?.type === 'drawing' ? selectedLayer.width : defaults.brush.width} min={1} max={200} display={`${selectedLayer?.type === 'drawing' ? selectedLayer.width : defaults.brush.width}px`} onChange={(v) => patchLayer({ width: v }, false)} onCommit={() => doc && commit({ ...doc })} />
            <p className={styles.hintText}>{L('橡皮擦只会移除画笔笔画，不会修改原始照片。', 'The eraser removes brush strokes only; your photo is never altered.')}</p>
          </>
        )}
        {selectedLayer && (
          <>
            <RangeField label={L('不透明度', 'Opacity')} value={Math.round(selectedLayer.opacity * 100)} min={0} max={100} display={`${Math.round(selectedLayer.opacity * 100)}%`} onChange={(v) => patchLayer({ opacity: v / 100 }, false)} onCommit={() => doc && commit({ ...doc })} />
            {selectedLayer.type !== 'drawing' && selectedLayer.type !== 'arrow' && selectedLayer.type !== 'line' && (
              <RangeField label={L('旋转', 'Rotation')} value={selectedLayer.rotation} min={-180} max={180} display={`${selectedLayer.rotation}°`} onChange={(v) => patchLayer({ rotation: v }, false)} onCommit={() => doc && commit({ ...doc })} />
            )}
          </>
        )}
      </PanelSection>
    );
  };

  const LayersList = () => (
    <PanelSection title={`${L('图层', 'Layers')} (${doc.layers.length})`}>
      {doc.layers.length === 0 ? (
        <p className={styles.hintText}>{L('添加文字、形状、箭头、涂鸦或图片。它们会作为图层显示在照片上方。', 'Add text, shapes, arrows, drawings or images. They appear here as layers above the photo.')}</p>
      ) : (
        <ul className={styles.layerList} aria-label={L('图层', 'Layers')}>
          {[...doc.layers].reverse().map((layer) => (
            <li key={layer.id} className={styles.layerItem} data-selected={layer.id === selectedId} onClick={() => setSelectedId(layer.id)}>
              {renamingId === layer.id ? (
                <input autoFocus className={styles.layerInput} aria-label={L('图层名称', 'Layer name')} value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onBlur={() => { patchLayer({ name: renameValue || layer.name }, true, layer.id); setRenamingId(null); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenamingId(null); }} />
              ) : (
                <button type="button" className={styles.layerName} style={{ opacity: layer.visible ? 1 : 0.5 }} onDoubleClick={() => { setRenamingId(layer.id); setRenameValue(layer.name); }} title={L('双击重命名', 'Double-click to rename')}>{layer.name}</button>
              )}
              <button type="button" className={styles.miniBtn} aria-label={L('上移', 'Move up')} title={L('上移', 'Move up')} onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, 1); }}><ArrowUp size={13} /></button>
              <button type="button" className={styles.miniBtn} aria-label={L('下移', 'Move down')} title={L('下移', 'Move down')} onClick={(e) => { e.stopPropagation(); moveLayer(layer.id, -1); }}><ArrowDown size={13} /></button>
              <button type="button" className={styles.miniBtn} aria-label={layer.visible ? L('隐藏', 'Hide') : L('显示', 'Show')} title={layer.visible ? L('隐藏', 'Hide') : L('显示', 'Show')} onClick={(e) => { e.stopPropagation(); commit({ ...doc, layers: doc.layers.map((l) => l.id === layer.id ? { ...l, visible: !l.visible } : l) }); }}>{layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button>
              <button type="button" className={styles.miniBtn} aria-label={L('复制', 'Duplicate')} title={L('复制', 'Duplicate')} onClick={(e) => { e.stopPropagation(); duplicateLayer(layer.id); }}><Copy size={13} /></button>
              <button type="button" className={styles.miniBtn} aria-label={L('删除', 'Delete')} title={L('删除', 'Delete')} onClick={(e) => { e.stopPropagation(); deleteLayer(layer.id); }}><Trash2 size={13} /></button>
            </li>
          ))}
        </ul>
      )}
    </PanelSection>
  );

  const statusText = busy
    ? L('处理中…', 'Working…')
    : error || notice || `${doc.source.width} × ${doc.source.height} → ${output.w} × ${output.h} · ${formatBytes(doc.size)} · ${Math.round(zoom * 100)}%`;

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={!hist.length} onClick={undo} title={L('撤销 (Ctrl+Z)', 'Undo (Ctrl+Z)')}><Undo2 size={14} /></button>
        <button className="ws-act" type="button" disabled={!future.length} onClick={redo} title={L('重做 (Ctrl+Shift+Z)', 'Redo (Ctrl+Shift+Z)')}><Redo2 size={14} /></button>
        <button className="ws-act" type="button" onClick={() => void saveProject()} title={L('保存 (Ctrl+S)', 'Save (Ctrl+S)')}><Save size={14} /><span>{L('保存', 'Save')}</span></button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => setExportOpen(true)} title={L('导出 (Ctrl+E)', 'Export (Ctrl+E)')}><Download size={14} /><span>{L('导出', 'Export')}</span></button>
      </WorkspaceActions>
      <WorkspaceStatus>{statusText}</WorkspaceStatus>
      <div className={styles.editor} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) { if (f.type.startsWith('image/')) loadFile(f); } }}>
        <input ref={fileRef} type="file" accept="image/*,.heic,.avif" className={styles.hidden} onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }} />
        <input ref={layerFileRef} type="file" accept="image/*" className={styles.hidden} onChange={(e) => { const f = e.target.files?.[0]; if (f) addImageLayer(f); e.target.value = ''; }} />
        <div className={styles.rail} role="toolbar" aria-label={L('编辑工具', 'Editing tools')}>
          {RAIL.map((item) => {
            const IconComp = item.icon;
            return (
              <span key={item.mode} className={styles.railSlot}>
                {item.dividerBefore && <i className={styles.railDivider} aria-hidden />}
                <button type="button" className={styles.railBtn} data-active={mode === item.mode} aria-label={L(item.zh, item.en)} aria-pressed={mode === item.mode} onClick={() => setMode(item.mode)}>
                  <IconComp size={18} />
                  <span className={styles.railTip} role="tooltip">{L(item.zh, item.en)}{item.key ? ` (${item.key.toUpperCase()})` : ''}</span>
                </button>
              </span>
            );
          })}
          <span className={styles.railSlot}>
            <i className={styles.railDivider} aria-hidden />
            <button type="button" className={styles.railBtn} aria-label={L('添加图片图层', 'Add image layer')} onClick={() => layerFileRef.current?.click()}><ImagePlus size={18} /><span className={styles.railTip} role="tooltip">{L('添加图片图层', 'Add image layer')}</span></button>
          </span>
        </div>
        <div className={styles.stage} ref={stageRef}>
          <div className={styles.viewport}>
            <div className={styles.canvasBox} style={{ width: Math.max(1, previewSize.w * zoom), height: Math.max(1, previewSize.h * zoom) }}>
              <canvas
                ref={canvasRef}
                className={styles.canvas}
                style={{ cursor: mode === 'text' ? 'text' : mode === 'select' ? 'default' : 'crosshair' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
              {mode === 'crop' && cropDraft && (
                <div className={styles.cropOverlay} style={{ left: `${(cropDraft.x / ts.w) * 100}%`, top: `${(cropDraft.y / ts.h) * 100}%`, width: `${(cropDraft.w / ts.w) * 100}%`, height: `${(cropDraft.h / ts.h) * 100}%` }} aria-hidden />
              )}
            </div>
          </div>
          <div className={styles.zoomBar}>
            <button type="button" className={styles.zoomBtn} aria-label={L('缩小', 'Zoom out')} title={L('缩小', 'Zoom out')} onClick={() => setZoom((z) => Math.max(0.02, z / 1.25))}><Minus size={14} /></button>
            {[0.25, 0.5, 1, 2].map((z) => <button key={z} type="button" className={styles.zoomBtn} data-active={Math.abs(zoom - z) < 0.001} onClick={() => setZoom(z)}>{z * 100}%</button>)}
            <button type="button" className={styles.zoomBtn} aria-label={L('放大', 'Zoom in')} title={L('放大', 'Zoom in')} onClick={() => setZoom((z) => Math.min(32, z * 1.25))}><Plus size={14} /></button>
            <button type="button" className={styles.zoomBtn} aria-label={L('适应屏幕', 'Fit to screen')} title={L('适应屏幕', 'Fit to screen')} onClick={fitToScreen}><Maximize size={14} /></button>
            <span className={styles.zoomValue}>{Math.round(zoom * 100)}%</span>
          </div>
        </div>
        <aside className={styles.panel} aria-label={L('照片编辑器选项', 'Photo editor options')}>
          <div className={styles.panelHead}>
            <strong>{panelTitle}</strong>
            <button type="button" className={styles.textBtn} onClick={removeImage}>{L('更换图片', 'Change image')}</button>
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {renderPanel()}
        </aside>
      </div>
      {exportOpen && (
        <div className={styles.modalBackdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) setExportOpen(false); }}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-label={L('导出图片', 'Export image')}>
            <div className={styles.modalHead}>
              <div><span className={styles.kicker}>LUV'S HUB</span><h2>{L('导出图片', 'Export image')}</h2></div>
              <button type="button" className={styles.miniBtn} aria-label={L('关闭', 'Close')} onClick={() => setExportOpen(false)}><Trash2 size={0} /><span aria-hidden>×</span></button>
            </div>
            <p className={styles.hintText}>{L('按完整分辨率导出，不包含 EXIF / GPS 元数据。', 'Rendered at full resolution. Metadata such as EXIF and GPS is not included.')}</p>
            <label className={styles.field}><span>{L('格式', 'Format')}</span>
              <select className={styles.select} value={exportFormat} onChange={(e) => setExportFormat(e.target.value as ExportFormat)}>
                <option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option>
              </select>
            </label>
            {exportFormat !== 'image/png' && (
              <RangeField label={L('质量', 'Quality')} value={exportQuality} min={1} max={100} display={`${exportQuality}%`} onChange={setExportQuality} />
            )}
            <p className={styles.exportSize}>{L('输出尺寸', 'Output size')}：<b>{output.w} × {output.h}</b> px</p>
            <div className={styles.twoCol}>
              <button type="button" className="btn" onClick={() => setExportOpen(false)}>{L('取消', 'Cancel')}</button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void runExport()}>{busy ? L('导出中…', 'Exporting…') : L('导出', 'Export')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PanelSection({ title, actions, children }: { title?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      {(title || actions) && <div className={styles.sectionTitle}><span>{title}</span>{actions}</div>}
      {children}
    </section>
  );
}

function RangeField({ label, value, min, max, step = 1, display, onChange, onCommit, onReset }: { label: string; value: number; min: number; max: number; step?: number; display: string; onChange: (value: number) => void; onCommit?: () => void; onReset?: () => void }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldHead}><span onDoubleClick={onReset} title={onReset ? 'Double-click to reset' : undefined}>{label}</span><b>{display}</b></span>
      <input className={styles.range} type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} onMouseUp={onCommit} onTouchEnd={onCommit} onKeyUp={onCommit} />
    </label>
  );
}

function Seg({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return (
    <div className={styles.seg} role="group">
      {options.map((opt) => <button key={opt.value} type="button" className={styles.segBtn} data-active={value === opt.value} aria-pressed={value === opt.value} onClick={() => onChange(opt.value)}>{opt.label}</button>)}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className={styles.field}>
      <span>{label}</span>
      <div className={styles.colorRow}>
        <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
        <input className={styles.input} type="text" aria-label={label + ' hex'} value={value} onChange={(e) => { const v = e.target.value.trim(); if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v); }} />
      </div>
    </div>
  );
}

function ColorToggleField({ label, value, fallback, onChange }: { label: string; value: string | null; fallback: string; onChange: (value: string | null) => void }) {
  return (
    <div className={styles.field}>
      <CheckField label={label} checked={value !== null} onChange={(on) => onChange(on ? fallback : null)} />
      {value !== null && <ColorField label={label} value={value} onChange={onChange} />}
    </div>
  );
}

function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={styles.check}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label>
  );
}
