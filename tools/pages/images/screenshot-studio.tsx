'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside } from '@/components/Workspace';
import type { PageProps } from '@/components/toolkit';
import {
  ASPECTS,
  DEFAULT_DESIGN,
  GRADIENT_PRESETS,
  computeLayout,
  drawStudio,
  exportStudio,
  fontFamilyOf,
  fontWeightNumber,
  normalizeHex,
  type AlignKind,
  type Annotation,
  type AnnoKind,
  type AspectKind,
  type BgMode,
  type DesignState,
  type FontKey,
  type FrameKind,
  type TextAnno,
  type WeightKind,
} from '@/lib/ops/screenshot-studio';
import { tr } from './studio-locale';
import s from './screenshot-studio.module.css';

type ToolId = 'design' | 'select' | 'arrow' | 'text' | 'box' | 'highlight' | 'redact' | 'pixelate';
type T = (zh: string, en: string) => string;

interface ArrowDraft { color: string; width: number; }
interface TextDraft { font: FontKey; weight: WeightKind; color: string; align: AlignKind; italic: boolean; shadow: boolean; bg: boolean; outline: boolean; }
interface BoxDraft { fill: boolean; stroke: boolean; color: string; width: number; radius: number; }
interface PixDraft { block: number; }

type Drag =
  | { kind: 'none' }
  | { kind: 'draw'; id: string; originX: number; originY: number; moved: boolean }
  | { kind: 'move'; id: string; startX: number; startY: number; startDx: number; startDy: number; moved: boolean };

const MAX_HISTORY = 80;
const MIN_SIZE = 4;

let uid = 0;
const nextId = () => `a${(uid += 1).toString(36)}${Date.now().toString(36).slice(-3)}`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const TOOL_LIST: ToolId[] = ['design', 'select', 'arrow', 'text', 'box', 'highlight', 'redact', 'pixelate'];
const ANNO_KIND: Partial<Record<ToolId, AnnoKind>> = { arrow: 'arrow', text: 'text', box: 'box', highlight: 'highlight', redact: 'redact', pixelate: 'pixelate' };

function labelOf(id: ToolId, t: T): string {
  switch (id) {
    case 'design': return t('设计', 'Design');
    case 'select': return t('选择与移动', 'Select & move');
    case 'arrow': return t('箭头 (A)', 'Arrow (A)');
    case 'text': return t('文字 (T)', 'Text (T)');
    case 'box': return t('方框 (R)', 'Box (R)');
    case 'highlight': return t('高亮 (H)', 'Highlight (H)');
    case 'redact': return t('遮挡 (X)', 'Redact (X)');
    case 'pixelate': return t('像素化 (P)', 'Pixelate (P)');
  }
}

function ToolIcon({ id }: { id: ToolId }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (id) {
    case 'design': return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" /></svg>;
    case 'select': return <svg {...common}><path d="M5 3l14 8-6 1.5L10 19z" /></svg>;
    case 'arrow': return <svg {...common}><path d="M4 20L20 4" /><path d="M13 4h7v7" /></svg>;
    case 'text': return <svg {...common}><path d="M4 6h16M12 6v14M9 20h6" /></svg>;
    case 'box': return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="2" /></svg>;
    case 'highlight': return <svg {...common}><path d="M4 17l10-10 3 3-7 10H4z" /><path d="M14 7l3-3 3 3-3 3" /></svg>;
    case 'redact': return <svg {...common}><rect x="4" y="7" width="16" height="10" rx="1" fill="currentColor" /></svg>;
    case 'pixelate': return <svg {...common}><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></svg>;
  }
}

function annoBox(a: Annotation) {
  if (a.type === 'arrow') {
    return { x: Math.min(a.x, a.x2), y: Math.min(a.y, a.y2), w: Math.abs(a.x2 - a.x), h: Math.abs(a.y2 - a.y) };
  }
  if (a.type === 'text') {
    const w = a.width || 24;
    const h = a.text.split('\n').length * a.size * 1.22;
    const x = a.align === 'left' ? a.x : a.align === 'right' ? a.x - w : a.x - w / 2;
    return { x, y: a.y, w, h };
  }
  return { x: Math.min(a.x, a.x + a.w), y: Math.min(a.y, a.y + a.h), w: Math.abs(a.w), h: Math.abs(a.h) };
}

function hitAnno(annos: Annotation[], px: number, py: number): Annotation | null {
  for (let i = annos.length - 1; i >= 0; i -= 1) {
    const a = annos[i];
    const b = annoBox(a);
    const pad = a.type === 'text' ? 10 : 6;
    if (px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad) return a;
  }
  return null;
}

function translateAnno(a: Annotation, dx: number, dy: number): Annotation {
  if (a.type === 'arrow') return { ...a, x: a.x + dx, y: a.y + dy, x2: a.x2 + dx, y2: a.y2 + dy };
  return { ...a, x: a.x + dx, y: a.y + dy };
}

function textWidthOf(a: TextAnno): number {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return a.width;
  ctx.font = `${a.italic ? 'italic ' : ''}${fontWeightNumber(a.weight)} ${a.size}px ${fontFamilyOf(a.font)}`;
  const lines = a.text.split('\n');
  let w = 0;
  for (const ln of lines) w = Math.max(w, ctx.measureText(ln || ' ').width);
  return Math.max(24, Math.round(w));
}

export default function ScreenshotStudioPage({ locale }: PageProps) {
  const t: T = (zh, en) => tr(locale, zh, en);

  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [design, setDesign] = useState<DesignState>(DEFAULT_DESIGN);
  const [tool, setTool] = useState<ToolId>('design');
  const [annos, setAnnos] = useState<Annotation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState<Annotation[][]>([]);
  const [future, setFuture] = useState<Annotation[][]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [exportFmt, setExportFmt] = useState<'png' | 'webp' | 'jpeg'>('png');
  const [textDraft, setTextDraft] = useState('Text');
  const [arrowDraft, setArrowDraft] = useState<ArrowDraft>({ color: '#ff3b30', width: 6 });
  const [textStyle, setTextStyle] = useState<TextDraft>({ font: 'sans', weight: 'bold', color: '#ff3b30', align: 'left', italic: false, shadow: false, bg: false, outline: false });
  const [boxDraft, setBoxDraft] = useState<BoxDraft>({ fill: false, stroke: true, color: '#ff3b30', width: 4, radius: 8 });
  const [hiDraft, setHiDraft] = useState('#ffe14d');
  const [pixDraft, setPixDraft] = useState<PixDraft>({ block: 14 });
  const [editingText, setEditingText] = useState<string | null>(null);
  const [stageW, setStageW] = useState(900);

  const fileInput = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<Drag>({ kind: 'none' });
  const draftRef = useRef<Annotation | null>(null);
  const annosRef = useRef<Annotation[]>([]);
  annosRef.current = annos;

  const sel = useMemo(() => annos.find((a) => a.id === selected) ?? null, [annos, selected]);
  const selKind = sel?.type;

  // ---------- file loading ----------
  const loadFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) { setErr(t('请选择图片文件', 'Choose an image file')); return; }
    const url = URL.createObjectURL(f);
    const image = new Image();
    image.onload = () => {
      setImg(image);
      setFile(f);
      setImgSize({ w: image.naturalWidth, h: image.naturalHeight });
      setAnnos([]); setSelected(null); setHistory([]); setFuture([]); setErr('');
      setTool('design'); setEditingText(null);
      URL.revokeObjectURL(url);
    };
    image.onerror = () => { setErr(t('无法读取这张图片', 'Could not read this image')); URL.revokeObjectURL(url); };
    image.src = url;
  }, [t]);

  const resetAll = useCallback(() => {
    setFile(null); setImg(null); setImgSize({ w: 0, h: 0 });
    setDesign(DEFAULT_DESIGN); setAnnos([]); setSelected(null); setHistory([]); setFuture([]);
    setTool('design'); setErr(''); setEditingText(null);
  }, []);

  const onPick = (f: File | undefined) => { if (f) loadFile(f); };

  // ---------- paste anywhere before upload ----------
  useEffect(() => {
    if (img) return;
    const onPaste = (ev: ClipboardEvent) => {
      const items = Array.from(ev.clipboardData?.items ?? []);
      const item = items.find((it) => it.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) { ev.preventDefault(); loadFile(f); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [img, loadFile]);

  // ---------- stage width measurement ----------
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 900;
      setStageW(Math.max(200, w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [img]);

  // ---------- layout + preview scale ----------
  const layout = useMemo(() => (img ? computeLayout(imgSize.w, imgSize.h, design) : null), [img, imgSize, design]);
  const previewScale = useMemo(() => {
    if (!layout) return 1;
    const maxW = Math.min(stageW - 40, 1400);
    const maxH = 760;
    return Math.min(1, maxW / layout.width, maxH / layout.height);
  }, [layout, stageW]);

  const renderPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img || !layout) return;
    const cw = Math.max(1, Math.round(layout.width * previewScale));
    const ch = Math.max(1, Math.round(layout.height * previewScale));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(previewScale, previewScale);
    drawStudio(ctx, img, { ...design, annotations: annos }, imgSize.w, imgSize.h, draftRef.current);
    ctx.restore();
  }, [img, layout, design, annos, imgSize, previewScale]);

  useEffect(() => { renderPreview(); }, [renderPreview]);

  // Double-click a text annotation in Design/Select mode to edit it.
  const editText = useCallback((x: number, y: number) => {
    const hit = [...annosRef.current].reverse().find((a) => a.type === 'text' && (() => { const b = annoBox(a); return x >= b.x - 12 && x <= b.x + b.w + 12 && y >= b.y - 12 && y <= b.y + b.h + 12; })());
    if (hit && hit.type === 'text') { setSelected(hit.id); setEditingText(hit.id); setTool('text'); }
  }, []);

  // ---------- history ----------
  const commit = useCallback((next: Annotation[], before?: Annotation[]) => {
    setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), before ?? annosRef.current]);
    setFuture([]);
    setAnnos(next);
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setFuture((f) => [...f, annosRef.current]);
      setAnnos(prev);
      setSelected(null);
      return h.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[f.length - 1];
      setHistory((h) => [...h, annosRef.current]);
      setAnnos(next);
      setSelected(null);
      return f.slice(0, -1);
    });
  }, []);

  // ---------- keyboard ----------
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const el = ev.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (typing) return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); if (ev.shiftKey) redo(); else undo(); return; }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') { ev.preventDefault(); redo(); return; }
      if (!img || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const k = ev.key.toLowerCase();
      if (k === 'a') setTool('arrow');
      else if (k === 't') setTool('text');
      else if (k === 'r') setTool('box');
      else if (k === 'h') setTool('highlight');
      else if (k === 'x') setTool('redact');
      else if (k === 'p') setTool('pixelate');
      else if (k === 'v') setTool('select');
      else if (k === 'escape') { setTool('design'); setSelected(null); setEditingText(null); }
      else if ((k === 'delete' || k === 'backspace') && selected) {
        ev.preventDefault();
        commit(annosRef.current.filter((a) => a.id !== selected));
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [img, selected, undo, redo, commit]);

  // ---------- pointer mapping: client -> screenshot pixels ----------
  const toImage = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !layout) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const k = layout.height / rect.height || 1;
    const px = (clientX - rect.left) * (layout.width / rect.width);
    const py = (clientY - rect.top) * k;
    return { x: px - layout.img.x, y: py - layout.img.y };
  }, [layout]);

  const onPointerDown = (ev: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!img || !layout || ev.button > 0) return;
    ev.preventDefault();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const p = toImage(ev.clientX, ev.clientY);
    if (tool === 'select' || tool === 'design') {
      const hit = hitAnno(annos, p.x, p.y);
      if (hit) {
        setSelected(hit.id);
        dragRef.current = { kind: 'move', id: hit.id, startX: p.x, startY: p.y, startDx: 0, startDy: 0, moved: false };
      } else { setSelected(null); }
      return;
    }
    if (tool === 'text') { addText(p.x, p.y); return; }
    const kind = ANNO_KIND[tool];
    if (!kind) return;
    const id = nextId();
    let draft: Annotation;
    if (kind === 'arrow') draft = { id, type: 'arrow', x: p.x, y: p.y, x2: p.x, y2: p.y, color: arrowDraft.color, width: arrowDraft.width };
    else if (kind === 'box') draft = { id, type: 'box', x: p.x, y: p.y, w: 0, h: 0, fill: boxDraft.fill, stroke: boxDraft.stroke, color: boxDraft.color, width: boxDraft.width, radius: boxDraft.radius };
    else if (kind === 'highlight') draft = { id, type: 'highlight', x: p.x, y: p.y, w: 0, h: 0, color: hiDraft };
    else if (kind === 'redact') draft = { id, type: 'redact', x: p.x, y: p.y, w: 0, h: 0, color: '#111111' };
    else draft = { id, type: 'pixelate', x: p.x, y: p.y, w: 0, h: 0, block: pixDraft.block };
    draftRef.current = draft;
    dragRef.current = { kind: 'draw', id, originX: p.x, originY: p.y, moved: false };
    renderPreview();
  };

  const onPointerMove = (ev: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.kind === 'none' || !layout) return;
    const p = toImage(ev.clientX, ev.clientY);
    if (drag.kind === 'draw') {
      const d = draftRef.current;
      if (!d) return;
      const cx = clamp(p.x, 0, imgSize.w), cy = clamp(p.y, 0, imgSize.h);
      if (d.type === 'arrow') { d.x2 = cx; d.y2 = cy; }
      else if (d.type !== 'text') { d.w = cx - drag.originX; d.h = cy - drag.originY; }
      drag.moved = Math.abs(cx - drag.originX) > 2 || Math.abs(cy - drag.originY) > 2;
      renderPreview();
    } else {
      drag.startDx = p.x - drag.startX;
      drag.startDy = p.y - drag.startY;
      drag.moved = drag.moved || Math.abs(drag.startDx) > 2 || Math.abs(drag.startDy) > 2;
      setAnnos((prev) => prev.map((a) => (a.id === drag.id ? translateAnno(a, drag.startDx, drag.startDy) : a)));
    }
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = { kind: 'none' };
    if (drag.kind === 'draw') {
      const d = draftRef.current;
      draftRef.current = null;
      if (d && drag.moved) {
        let next: Annotation = d;
        if (d.type === 'box' || d.type === 'highlight' || d.type === 'redact' || d.type === 'pixelate') {
          const x = d.w < 0 ? d.x + d.w : d.x;
          const y = d.h < 0 ? d.y + d.h : d.y;
          next = { ...d, x, y, w: Math.max(MIN_SIZE, Math.abs(d.w)), h: Math.max(MIN_SIZE, Math.abs(d.h)) };
        }
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), annosRef.current]);
        setFuture([]);
        setAnnos((prev) => [...prev, next]);
        setSelected(next.id);
      }
      renderPreview();
      return;
    }
    if (drag.kind === 'move' && drag.moved) {
      const moved = annosRef.current;
      const back = moved.map((a) => (a.id === drag.id ? translateAnno(a, -drag.startDx, -drag.startDy) : a));
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), back]);
      setFuture([]);
    }
  };

  // ---------- text ----------
  const addText = (x: number, y: number) => {
    const base: TextAnno = {
      id: nextId(), type: 'text', x, y, text: textDraft || 'Text',
      font: textStyle.font, weight: textStyle.weight, color: textStyle.color, align: textStyle.align,
      italic: textStyle.italic, shadow: textStyle.shadow, bg: textStyle.bg, outline: textStyle.outline,
      size: Math.round(Math.max(18, imgSize.w * 0.035)), width: 24,
    };
    base.width = textWidthOf(base);
    base.x = clamp(x, 0, imgSize.w);
    base.y = clamp(y, 0, imgSize.h);
    commit([...annosRef.current, base]);
    setSelected(base.id);
    setEditingText(base.id);
  };

  const updateSelected = useCallback((patch: Partial<Annotation>) => {
    if (!selected) return;
    setAnnos((prev) => prev.map((a) => {
      if (a.id !== selected) return a;
      const merged = { ...a, ...patch } as Annotation;
      if (merged.type === 'text') merged.width = textWidthOf(merged);
      return merged;
    }));
  }, [selected]);

  /** Apply a property edit to the selected annotation (same kind) and to the next-draw defaults. */
  const editProp = useCallback((patch: Record<string, unknown>) => {
    if (selKind && ANNO_KIND[tool] === selKind) updateSelected(patch as Partial<Annotation>);
    if (tool === 'arrow') setArrowDraft((d) => ({ ...d, ...(patch as Partial<ArrowDraft>) }));
    if (tool === 'text') setTextStyle((d) => ({ ...d, ...(patch as Partial<TextDraft>) }));
    if (tool === 'box') setBoxDraft((d) => ({ ...d, ...(patch as Partial<BoxDraft>) }));
    if (tool === 'highlight' && typeof patch.color === 'string') setHiDraft(patch.color);
    if (tool === 'pixelate' && typeof patch.block === 'number') setPixDraft({ block: patch.block });
  }, [tool, selKind, updateSelected]);

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    commit(annosRef.current.filter((a) => a.id !== selected));
    setSelected(null);
  }, [selected, commit]);

  // ---------- export ----------
  const doExport = useCallback(async () => {
    if (!img) return;
    setBusy(true); setErr('');
    try {
      const mime = exportFmt === 'png' ? 'image/png' : exportFmt === 'webp' ? 'image/webp' : 'image/jpeg';
      const res = await exportStudio(img, imgSize.w, imgSize.h, { ...design, annotations: annos }, mime, 0.92);
      const base = (file?.name ?? 'screenshot').replace(/\.[^.]+$/, '');
      downloadBlob(res.blob, `${base}-studio.${exportFmt === 'jpeg' ? 'jpg' : exportFmt}`);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : String(ex));
    } finally { setBusy(false); }
  }, [img, imgSize, design, annos, file, exportFmt]);

  // ================= upload surface ===================
  if (!img) {
    return (
      <>
        <WorkspaceActions>
          <button className="ws-act ws-act-primary" type="button" onClick={() => fileInput.current?.click()}>
            <Icon name="image" size={14} />{t('选择文件', 'Choose file')}
          </button>
        </WorkspaceActions>
        <WorkspaceStatus>{t('拖入或粘贴一张截图', 'Drop or paste a screenshot')}</WorkspaceStatus>
        <div className={s.root}>
          <div
            className={s.dropHero}
            data-dragging={dragging}
            role="button"
            tabIndex={0}
            onClick={() => fileInput.current?.click()}
            onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fileInput.current?.click(); } }}
            onDragOver={(ev) => { ev.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(ev) => { ev.preventDefault(); setDragging(false); onPick(ev.dataTransfer.files?.[0]); }}
          >
            <span className={s.dropIcon}><Icon name="imageup" size={30} /></span>
            <h2 className={s.dropTitle}>{t('拖入或粘贴一张截图', 'Drop or paste a screenshot')}</h2>
            <p className={s.dropSub}>{t('添加窗口边框、背景、阴影和标注', 'Add a window frame, background, shadow and annotations')}</p>
            <div className={s.dropActions}>
              <button className="btn btn-primary" type="button" onClick={(ev) => { ev.stopPropagation(); fileInput.current?.click(); }}>
                <Icon name="upload" size={14} />{t('选择文件', 'Choose file')}
              </button>
              <span className={s.dropHint}><kbd>Ctrl</kbd> + <kbd>V</kbd> {t('粘贴', 'to paste')}</span>
            </div>
            <p className={s.dropNote}><Icon name="cloudoff" size={13} />{t('文件只保留在本设备上', 'Your files stay on this device')}</p>
          </div>
        </div>
        <input ref={fileInput} type="file" accept="image/*" className="sr-only" onChange={(ev) => { onPick(ev.target.files?.[0]); ev.currentTarget.value = ''; }} />
        {err ? <p className={s.error}>{err}</p> : null}
      </>
    );
  }

  const srcDims = `${imgSize.w}×${imgSize.h}`;
  const outDims = layout ? `${layout.width}×${layout.height}` : '—';
  const cursor = tool === 'select' ? 'default' : tool === 'design' ? 'default' : 'crosshair';

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" onClick={undo} disabled={!history.length} title={t('撤销 (Ctrl+Z)', 'Undo (Ctrl+Z)')}><Icon name="back" size={14} />{t('撤销', 'Undo')}</button>
        <button className="ws-act" type="button" onClick={redo} disabled={!future.length} title={t('重做 (Ctrl+Shift+Z)', 'Redo (Ctrl+Shift+Z)')}><Icon name="arrow-right" size={14} />{t('重做', 'Redo')}</button>
        <button className="ws-act" type="button" onClick={resetAll} title={t('新建并回到上传', 'New — back to upload')}><Icon name="plus" size={14} />{t('新建', 'New')}</button>
        <label className={s.fmtPick} aria-label={t('导出格式', 'Export format')}>
          <select value={exportFmt} onChange={(ev) => setExportFmt(ev.target.value as 'png' | 'webp' | 'jpeg')}>
            <option value="png">PNG</option>
            <option value="webp">WebP</option>
            <option value="jpeg">JPEG</option>
          </select>
        </label>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void doExport()} disabled={busy} title={t('导出全分辨率图片', 'Export at full resolution')}>
          <Icon name="download" size={14} />{busy ? t('导出中…', 'Exporting…') : t('导出', 'Export')}
        </button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={err ? 'error' : 'ok'} aria-hidden />
        {err ? err : `${srcDims} → ${outDims} · ${formatBytes(file?.size ?? 0)}`}
      </WorkspaceStatus>
      <input ref={fileInput} type="file" accept="image/*" className="sr-only" onChange={(ev) => { onPick(ev.target.files?.[0]); ev.currentTarget.value = ''; }} />
      <div className={s.shell}>
        <nav className={s.rail} aria-label={t('工具', 'Tools')}>
          {TOOL_LIST.map((id) => (
            <button
              key={id}
              type="button"
              className={s.toolBtn}
              data-on={tool === id}
              title={labelOf(id, t)}
              aria-label={labelOf(id, t)}
              aria-pressed={tool === id}
              onClick={() => { setTool(id); setSelected(null); setEditingText(null); }}
            >
              <ToolIcon id={id} />
              <span className={s.tip}>{labelOf(id, t)}</span>
            </button>
          ))}
        </nav>
        <div
          className={s.stage}
          ref={stageRef}
          onDragOver={(ev) => ev.preventDefault()}
          onDrop={(ev) => { ev.preventDefault(); onPick(ev.dataTransfer.files?.[0]); }}
        >
          <div className={s.canvasWrap}>
            <canvas
              ref={canvasRef}
              className={s.canvas}
              style={{ cursor }}
              data-tool={tool}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={(ev) => { const p = toImage(ev.clientX, ev.clientY); editText(p.x, p.y); }}
            />
          </div>
          <p className={s.stageHint}>{
            tool === 'select' ? t('点击选中标注，拖动即可移动；Delete 删除。', 'Click to select an annotation, drag to move it; Delete removes it.')
              : tool === 'design' ? t('在左侧选择工具，然后在截图上拖拽。', 'Choose a tool on the left, then drag on the screenshot.')
                : tool === 'text' ? t('点击截图添加文字，可在右侧修改内容与样式。', 'Click the screenshot to add text; edit it and its style on the right.')
                  : t('在截图上拖拽绘制。', 'Drag on the screenshot to draw.')
          }</p>
        </div>
        <WsAside label={t('工具选项', 'Tool options')}>
          <div className={s.panel}>
            {tool === 'design' && (
              <DesignPanel design={design} onChange={(patch) => setDesign((d) => ({ ...d, ...patch }))} t={t} />
            )}
            {tool === 'select' && (
              <SelectPanel annos={annos} selected={selected} onSelect={setSelected} onDelete={deleteSelected} t={t} />
            )}
            {tool === 'arrow' && (
              <ArrowPanel
                color={sel?.type === 'arrow' ? sel.color : arrowDraft.color}
                width={sel?.type === 'arrow' ? sel.width : arrowDraft.width}
                onChange={editProp} t={t}
              />
            )}
            {tool === 'text' && (
              <TextPanel
                draft={textDraft} onDraft={setTextDraft}
                style={sel?.type === 'text' ? { font: sel.font, weight: sel.weight, color: sel.color, align: sel.align, italic: sel.italic, shadow: sel.shadow, bg: sel.bg, outline: sel.outline } : textStyle}
                text={sel?.type === 'text' ? sel.text : null}
                onText={(v) => updateSelected({ text: v } as Partial<Annotation>)}
                onChange={editProp}
                onDelete={deleteSelected}
                t={t}
              />
            )}
            {tool === 'box' && (
              <BoxPanel
                props={sel?.type === 'box' ? { fill: sel.fill, stroke: sel.stroke, color: sel.color, width: sel.width, radius: sel.radius } : boxDraft}
                onChange={editProp} t={t}
              />
            )}
            {tool === 'highlight' && (
              <HighlightPanel color={sel?.type === 'highlight' ? sel.color : hiDraft} onChange={editProp} t={t} />
            )}
            {tool === 'redact' && (
              <div className={s.sec}>
                <h3 className={s.secTitle}>{t('遮挡', 'Redact')}</h3>
                <p className={s.hint}>{t('在截图上拖拽，用实心黑色块遮挡敏感内容。导出后不可还原。', 'Drag on the screenshot to cover sensitive content with a solid black block. It cannot be undone after export.')}</p>
              </div>
            )}
            {tool === 'pixelate' && (
              <PixelatePanel block={sel?.type === 'pixelate' ? sel.block : pixDraft.block} onChange={editProp} t={t} />
            )}
          </div>
        </WsAside>
      </div>
    </>
  );
}

// =====================================================================
// Panels
// =====================================================================

function Seg({ opts, value, onPick }: { opts: { id: string; label: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className={s.seg} role="radiogroup">
      {opts.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} data-on={value === o.id} className={s.segBtn} onClick={() => onPick(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

function ColorField({ label, value, onChange, t }: { label: string; value: string; onChange: (v: string) => void; t: T }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  return (
    <div className={s.colorField}>
      <span className={s.fieldLabel}>{label}</span>
      <div className={s.colorRow}>
        <input
          className={s.colorInput}
          type="color"
          value={normalizeHex(value, '#000000')}
          onChange={(ev) => onChange(ev.target.value)}
          aria-label={label}
        />
        <input
          className={s.hexInput}
          type="text"
          value={text}
          spellCheck={false}
          onChange={(ev) => {
            setText(ev.target.value);
            const v = ev.target.value.trim();
            if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) onChange(normalizeHex(v, value));
          }}
          onBlur={() => setText(normalizeHex(text, value))}
          aria-label={t('十六进制颜色', 'Hex colour')}
        />
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, suffix = '' }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string;
}) {
  return (
    <label className={s.field}>
      <span className={s.fieldLabel}><span>{label}</span><b>{value}{suffix}</b></span>
      <input className={s.range} type="range" min={min} max={max} step={step} value={value} onChange={(ev) => onChange(Number(ev.target.value))} aria-label={label} />
    </label>
  );
}

function DesignPanel({ design, onChange, t }: { design: DesignState; onChange: (patch: Partial<DesignState>) => void; t: T }) {
  const bgModes: { id: BgMode; label: string }[] = [
    { id: 'gradient', label: t('渐变', 'Gradient') },
    { id: 'solid', label: t('纯色', 'Solid') },
    { id: 'blur', label: t('模糊', 'Blur') },
    { id: 'none', label: t('无', 'None') },
  ];
  const frames: { id: FrameKind; label: string }[] = [
    { id: 'none', label: t('无', 'None') },
    { id: 'macos', label: 'macOS' },
    { id: 'windows', label: 'Windows' },
    { id: 'browser', label: t('浏览器', 'Browser') },
    { id: 'phone', label: t('手机', 'Phone') },
    { id: 'laptop', label: t('笔记本', 'Laptop') },
  ];
  const aspects = ASPECTS.map((a) => ({ id: a.id, label: a.id === 'auto' ? t('自动', 'Auto') : a.id }));
  const pickPreset = (id: string) => {
    const p = GRADIENT_PRESETS.find((x) => x.id === id);
    if (p) onChange({ preset: p.id, start: p.start, end: p.end });
  };
  return (
    <>
      <div className={s.sec}>
        <h3 className={s.secTitle}>{t('背景', 'Background')}</h3>
        <Seg opts={bgModes} value={design.bgMode} onPick={(id) => onChange({ bgMode: id as BgMode })} />
        {design.bgMode === 'gradient' && (
          <>
            <div className={s.presets} role="group" aria-label={t('渐变预设', 'Gradient presets')}>
              {GRADIENT_PRESETS.map((p) => (
                <button key={p.id} type="button" className={s.preset} data-on={design.preset === p.id} title={p.id} aria-label={p.id} onClick={() => pickPreset(p.id)}>
                  <span className={s.swatch} style={{ background: `linear-gradient(135deg, ${p.start}, ${p.end})` }} />
                  <span className={s.presetName}>{p.id}</span>
                </button>
              ))}
            </div>
            <ColorField label={t('起始颜色', 'Start color')} value={design.start} onChange={(v) => onChange({ start: v, preset: '' })} t={t} />
            <ColorField label={t('结束颜色', 'End color')} value={design.end} onChange={(v) => onChange({ end: v, preset: '' })} t={t} />
            <Slider label={t('角度', 'Angle')} value={design.angle} min={0} max={360} step={1} suffix="°" onChange={(v) => onChange({ angle: v })} />
          </>
        )}
        {design.bgMode === 'solid' && (
          <ColorField label={t('背景颜色', 'Background color')} value={design.solid} onChange={(v) => onChange({ solid: v })} t={t} />
        )}
        {design.bgMode === 'blur' && (
          <p className={s.hint}>{t('使用截图本身的模糊副本作为背景。', 'Uses a blurred copy of the screenshot as the background.')}</p>
        )}
      </div>
      <div className={s.sec}>
        <h3 className={s.secTitle}>{t('边框', 'Frame')}</h3>
        <Seg opts={frames} value={design.frame} onPick={(id) => onChange({ frame: id as FrameKind })} />
        <div className={s.themeRow}>
          <Seg opts={[{ id: 'dark', label: t('深色', 'Dark') }, { id: 'light', label: t('浅色', 'Light') }]} value={design.frameTheme} onPick={(id) => onChange({ frameTheme: id as 'dark' | 'light' })} />
        </div>
        <Slider label={t('圆角', 'Corner radius')} value={design.radius} min={0} max={40} step={1} onChange={(v) => onChange({ radius: v })} />
      </div>
      <div className={s.sec}>
        <h3 className={s.secTitle}>{t('布局', 'Layout')}</h3>
        <Slider label={t('留白', 'Padding')} value={design.padding} min={0} max={30} step={0.5} suffix="%" onChange={(v) => onChange({ padding: v })} />
        <Slider label={t('阴影', 'Shadow')} value={design.shadow} min={0} max={100} step={1} onChange={(v) => onChange({ shadow: v })} />
      </div>
      <div className={s.sec}>
        <h3 className={s.secTitle}>{t('画布比例', 'Canvas aspect')}</h3>
        <Seg opts={aspects} value={design.aspect} onPick={(id) => onChange({ aspect: id as AspectKind })} />
      </div>
      <div className={s.sec}>
        <h3 className={s.secTitle}>{t('透视', 'Perspective')}</h3>
        <Slider label={t('旋转', 'Rotate')} value={design.rotate} min={-20} max={20} step={0.5} suffix="°" onChange={(v) => onChange({ rotate: v })} />
        <Slider label={t('垂直倾斜', 'Tilt vertical')} value={design.tiltV} min={-35} max={35} step={0.5} suffix="°" onChange={(v) => onChange({ tiltV: v })} />
        <Slider label={t('水平倾斜', 'Tilt horizontal')} value={design.tiltH} min={-35} max={35} step={0.5} suffix="°" onChange={(v) => onChange({ tiltH: v })} />
      </div>
    </>
  );
}

function SelectPanel({ annos, selected, onSelect, onDelete, t }: { annos: Annotation[]; selected: string | null; onSelect: (id: string | null) => void; onDelete: () => void; t: T }) {
  const nameOf = (a: Annotation) => {
    switch (a.type) {
      case 'arrow': return t('箭头', 'Arrow');
      case 'text': return t('文字', 'Text');
      case 'box': return t('方框', 'Box');
      case 'highlight': return t('高亮', 'Highlight');
      case 'redact': return t('遮挡', 'Redact');
      case 'pixelate': return t('像素化', 'Pixelate');
    }
  };
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('标注', 'Annotations')} ({annos.length})</h3>
      <p className={s.hint}>{t('先选择工具，然后在截图上拖拽。遮挡与像素化会永久隐藏导出图片中的内容。', 'Choose a tool, then drag on the screenshot. Redact and pixelate permanently hide content in the exported image.')}</p>
      {annos.length === 0 ? (
        <p className={s.empty}>{t('还没有标注。', 'No annotations yet.')}</p>
      ) : (
        <ul className={s.list}>
          {annos.map((a) => (
            <li key={a.id}>
              <button type="button" className={s.listItem} data-on={selected === a.id} onClick={() => onSelect(a.id)}>
                <span className={s.listDot} data-kind={a.type} />
                <span className={s.listName}>{a.type === 'text' ? (a.text || t('文字', 'Text')).slice(0, 22) : nameOf(a)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className={s.dangerBtn} disabled={!selected} onClick={onDelete}>
        <Icon name="trash" size={14} />{t('删除所选', 'Delete selected')}
      </button>
    </div>
  );
}

function ArrowPanel({ color, width, onChange, t }: { color: string; width: number; onChange: (p: Record<string, unknown>) => void; t: T }) {
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('箭头', 'Arrow')}</h3>
      <ColorField label={t('颜色', 'Color')} value={color} onChange={(v) => onChange({ color: v })} t={t} />
      <Slider label={t('宽度', 'Width')} value={width} min={1} max={80} step={1} onChange={(v) => onChange({ width: v })} />
    </div>
  );
}

function TextPanel({ draft, onDraft, style, text, onText, onChange, onDelete, t }: {
  draft: string; onDraft: (v: string) => void; style: TextDraft; text: string | null; onText: (v: string) => void;
  onChange: (p: Record<string, unknown>) => void; onDelete: () => void; t: T;
}) {
  const fonts: { id: FontKey; label: string }[] = [
    { id: 'sans', label: t('无衬线', 'Sans') }, { id: 'serif', label: t('衬线', 'Serif') }, { id: 'mono', label: t('等宽', 'Mono') },
    { id: 'rounded', label: t('圆体', 'Rounded') }, { id: 'condensed', label: t('窄体', 'Condensed') }, { id: 'handwritten', label: t('手写', 'Handwritten') },
  ];
  const weights: { id: WeightKind; label: string }[] = [
    { id: 'regular', label: t('常规', 'Regular') }, { id: 'semibold', label: t('半粗', 'Semibold') },
    { id: 'bold', label: t('粗体', 'Bold') }, { id: 'heavy', label: t('特粗', 'Heavy') },
  ];
  const aligns: { id: AlignKind; label: string }[] = [
    { id: 'left', label: t('左', 'Left') }, { id: 'center', label: t('居中', 'Center') }, { id: 'right', label: t('右', 'Right') },
  ];
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('文字', 'Text')}</h3>
      <label className={s.field}>
        <span className={s.fieldLabel}>{t('内容', 'Text')}</span>
        <textarea
          className={s.textarea}
          rows={2}
          value={text !== null ? text : draft}
          placeholder={t('输入文字…', 'Type something…')}
          onChange={(ev) => { if (text !== null) onText(ev.target.value); else onDraft(ev.target.value); }}
          aria-label={t('文字内容', 'Text content')}
        />
      </label>
      <label className={s.field}>
        <span className={s.fieldLabel}>{t('字体', 'Font')}</span>
        <select className={s.select} value={style.font} onChange={(ev) => onChange({ font: ev.target.value })}>
          {fonts.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      </label>
      <label className={s.field}>
        <span className={s.fieldLabel}>{t('字重', 'Weight')}</span>
        <select className={s.select} value={style.weight} onChange={(ev) => onChange({ weight: ev.target.value })}>
          {weights.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
        </select>
      </label>
      <ColorField label={t('颜色', 'Color')} value={style.color} onChange={(v) => onChange({ color: v })} t={t} />
      <Seg opts={aligns} value={style.align} onPick={(id) => onChange({ align: id })} />
      <div className={s.checks}>
        {([['italic', t('斜体', 'Italic')], ['shadow', t('阴影', 'Shadow')], ['bg', t('背景', 'Background')], ['outline', t('描边', 'Outline')]] as [keyof TextDraft, string][]).map(([k, label]) => (
          <label key={k} className={s.check}>
            <input type="checkbox" checked={Boolean(style[k])} onChange={(ev) => onChange({ [k]: ev.target.checked })} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {text !== null && (
        <button type="button" className={s.dangerBtn} onClick={onDelete}><Icon name="trash" size={14} />{t('删除所选文字', 'Delete selected text')}</button>
      )}
    </div>
  );
}

function BoxPanel({ props, onChange, t }: { props: BoxDraft; onChange: (p: Record<string, unknown>) => void; t: T }) {
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('方框', 'Box')}</h3>
      <div className={s.checks}>
        <label className={s.check}><input type="checkbox" checked={props.fill} onChange={(ev) => onChange({ fill: ev.target.checked })} /><span>{t('填充', 'Fill')}</span></label>
        <label className={s.check}><input type="checkbox" checked={props.stroke} onChange={(ev) => onChange({ stroke: ev.target.checked })} /><span>{t('描边', 'Stroke')}</span></label>
      </div>
      <ColorField label={t('颜色', 'Color')} value={props.color} onChange={(v) => onChange({ color: v })} t={t} />
      <Slider label={t('描边宽度', 'Stroke width')} value={props.width} min={1} max={80} step={1} onChange={(v) => onChange({ width: v })} />
      <Slider label={t('圆角', 'Corner radius')} value={props.radius} min={0} max={200} step={1} onChange={(v) => onChange({ radius: v })} />
    </div>
  );
}

function HighlightPanel({ color, onChange, t }: { color: string; onChange: (p: Record<string, unknown>) => void; t: T }) {
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('高亮', 'Highlight')}</h3>
      <ColorField label={t('颜色', 'Color')} value={color} onChange={(v) => onChange({ color: v })} t={t} />
      <p className={s.hint}>{t('在截图上拖拽，用荧光笔效果标记重点内容。', 'Drag on the screenshot to mark content with a marker-like highlight.')}</p>
    </div>
  );
}

function PixelatePanel({ block, onChange, t }: { block: number; onChange: (p: Record<string, unknown>) => void; t: T }) {
  return (
    <div className={s.sec}>
      <h3 className={s.secTitle}>{t('像素化', 'Pixelate')}</h3>
      <Slider label={t('像素块大小', 'Block size')} value={block} min={4} max={60} step={1} onChange={(v) => onChange({ block: v })} />
      <p className={s.hint}>{t('在截图上拖拽，把区域变成马赛克以隐藏内容。', 'Drag on the screenshot to mosaic an area and hide its content.')}</p>
    </div>
  );
}
