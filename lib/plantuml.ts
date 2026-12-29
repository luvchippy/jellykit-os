/** Local, browser-only PlantUML integration powered by @plantuml/core (MIT). */
import { deflateSync, inflateSync } from 'fflate';

export interface PlantUmlRenderOptions {
  dark?: boolean;
  maxSvgSize?: number;
}

export interface PlantUmlEngine {
  render: (lines: string[], targetId: string, options?: PlantUmlRenderOptions) => void;
  renderToString: (
    lines: string[],
    onSuccess: (svg: string) => void,
    onError: (message: string) => void,
    options?: PlantUmlRenderOptions,
  ) => void;
}

export interface PlantUmlSize { width: number; height: number; }

export interface PlantUmlTemplate {
  id: string;
  name: { zh: string; en: string; ja: string; ko: string; ru: string };
  code: string;
}

/** Assets copied from node_modules/@plantuml/core by scripts/copy-vendor.mjs. */
export const PLANTUML_VIZ_SRC = '/vendor/plantuml/viz-global.js';
export const PLANTUML_ENGINE_SRC = '/vendor/plantuml/plantuml.js';
export const PLANTUML_STDLIB_BASE = '/vendor/plantuml/';

let enginePromise: Promise<PlantUmlEngine> | null = null;

function loadClassicScript(src: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.reject(new Error('Not in a browser'));
  const selector = 'script[data-jk-src="' + src + '"]';
  const existing = document.querySelector<HTMLScriptElement>(selector);
  if (existing) {
    if (existing.dataset.loaded === '1') return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load ' + src)), { once: true });
    });
  }
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.jkSrc = src;
    script.addEventListener('load', () => { script.dataset.loaded = '1'; resolve(); }, { once: true });
    script.addEventListener('error', () => { script.remove(); reject(new Error('Failed to load ' + src)); }, { once: true });
    document.head.appendChild(script);
  });
}

/**
 * Loads the vendored PlantUML engine exactly once:
 *   1. viz-global.js as a classic script (defines globalThis.Viz);
 *   2. plantuml.js through a native dynamic import (webpackIgnore keeps it out
 *      of the Next.js bundle, so it is only fetched on this tool page).
 * The engine reads PLANTUML_STDLIB_BASE to lazy-load themes, emoji, OpenIconic
 * and stdlib bundles from our own /vendor/plantuml/ directory.
 */
export function loadPlantUmlEngine(): Promise<PlantUmlEngine> {
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    await loadClassicScript(PLANTUML_VIZ_SRC);
    const w = window as unknown as Record<string, unknown>;
    if (!w.PLANTUML_VIZ && w.Viz) w.PLANTUML_VIZ = w.Viz;
    w.PLANTUML_STDLIB_BASE = PLANTUML_STDLIB_BASE;
    const mod = (await import(/* webpackIgnore: true */ PLANTUML_ENGINE_SRC)) as PlantUmlEngine;
    if (!mod || typeof mod.renderToString !== 'function') throw new Error('PlantUML engine is unavailable');
    return mod;
  })().catch((error) => {
    enginePromise = null;
    throw error;
  });
  return enginePromise;
}

/** Renders PlantUML source to an SVG string on the local engine. */
export async function renderPlantUml(source: string, options?: PlantUmlRenderOptions): Promise<string> {
  const engine = await loadPlantUmlEngine();
  const lines = source.split(/\r\n|\r|\n/);
  return new Promise<string>((resolve, reject) => {
    const onSuccess = (svg: string) => resolve(svg);
    const onError = (message: string) => reject(new Error(message || 'PlantUML rendering failed'));
    if (options) engine.renderToString(lines, onSuccess, onError, options);
    else engine.renderToString(lines, onSuccess, onError);
  });
}

/** Width/height of a PlantUML SVG, from width/height attributes or viewBox. */
export function svgDimensions(svg: string): PlantUmlSize {
  const open = (svg.match(/<svg\b[^>]*>/i) || [''])[0];
  const width = Number((open.match(/\bwidth="([0-9.]+)/i) || [])[1] || 0);
  const height = Number((open.match(/\bheight="([0-9.]+)/i) || [])[1] || 0);
  if (width > 0 && height > 0) return { width, height };
  const box = (open.match(/\bviewBox="([^"]+)"/i) || [])[1];
  if (box) {
    const parts = box.split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return { width: parts[2], height: parts[3] };
  }
  return { width: 0, height: 0 };
}

/** Rasterises a PlantUML SVG into a PNG blob using a local canvas. */
export async function svgToPngBlob(svg: string, options: { dark?: boolean; scale?: number } = {}): Promise<Blob> {
  const { width, height } = svgDimensions(svg);
  if (!width || !height) throw new Error('Cannot read diagram size');
  const maxDim = Math.max(width, height);
  const scale = Math.max(0.1, Math.min(options.scale ?? 2, 4096 / maxDim));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  ctx.fillStyle = options.dark ? '#1e1e2e' : '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG to PNG conversion failed'));
      img.src = url;
    });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png');
  });
}

/* ---- PlantUML URL encoding (raw DEFLATE + URL-safe base64, same as plantuml.com) ---- */

const PLANTUML_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

export function encodePlantUml(source: string): string {
  const compressed = deflateSync(new TextEncoder().encode(source), { level: 9 });
  let out = '';
  for (let i = 0; i < compressed.length; i += 3) {
    const b1 = compressed[i];
    const b2 = compressed[i + 1] ?? 0;
    const b3 = compressed[i + 2] ?? 0;
    out +=
      PLANTUML_ALPHABET[b1 >> 2] +
      PLANTUML_ALPHABET[((b1 & 0x03) << 4) | (b2 >> 4)] +
      PLANTUML_ALPHABET[((b2 & 0x0f) << 2) | (b3 >> 6)] +
      PLANTUML_ALPHABET[b3 & 0x3f];
  }
  return out;
}

export function decodePlantUml(encoded: string): string {
  const clean = encoded.trim();
  if (!clean || clean.length % 4 !== 0) throw new Error('Invalid PlantUML fragment');
  const bytes = new Uint8Array((clean.length / 4) * 3);
  let pos = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const values = [0, 1, 2, 3].map((offset) => PLANTUML_ALPHABET.indexOf(clean[i + offset]));
    if (values.some((v) => v < 0)) throw new Error('Invalid PlantUML fragment');
    const [c1, c2, c3, c4] = values;
    bytes[pos++] = (c1 << 2) | (c2 >> 4);
    bytes[pos++] = ((c2 & 0x0f) << 4) | (c3 >> 2);
    bytes[pos++] = ((c3 & 0x03) << 6) | c4;
  }
  const inflated = inflateSync(bytes);
  return new TextDecoder('utf-8', { fatal: true }).decode(inflated);
}

/* ---- starter templates (mirroring the common PlantUML diagram types) ---- */

export const PLANTUML_TEMPLATES: PlantUmlTemplate[] = [
  {
    id: 'sequence',
    name: { zh: '时序图', en: 'Sequence', ja: 'シーケンス図', ko: '시퀀스 다이어그램', ru: 'Диаграмма последовательности' },
    code: [
      '@startuml',
      'title Login flow',
      'actor User as U',
      'participant "Browser" as B',
      'participant "Worker" as W',
      'database "Database" as D',
      'U -> B: enter password',
      'B -> W: POST /api/login',
      'W -> D: find user',
      'D --> W: user record',
      'W --> B: 200 { token }',
      'B --> U: logged in',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'class',
    name: { zh: '类图', en: 'Class', ja: 'クラス図', ko: '클래스 다이어그램', ru: 'Диаграмма классов' },
    code: [
      '@startuml',
      'class User {',
      '  +id: string',
      '  +name: string',
      '  +login()',
      '}',
      'class Order {',
      '  +id: string',
      '  +total: number',
      '}',
      'User "1" --> "*" Order : places',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'activity',
    name: { zh: '活动图', en: 'Activity', ja: 'アクティビティ図', ko: '활동 다이어그램', ru: 'Диаграмма деятельности' },
    code: [
      '@startuml',
      'start',
      ':Open Jellykit;',
      'if (Tool found?) then (yes)',
      '  :Use it directly;',
      'else (no)',
      '  :Search tools;',
      '  :Use the tool;',
      'endif',
      'stop',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'state',
    name: { zh: '状态图', en: 'State', ja: 'ステート図', ko: '상태 다이어그램', ru: 'Диаграмма состояний' },
    code: [
      '@startuml',
      '[*] --> Idle',
      'Idle --> Loading : fetch()',
      'Loading --> Ready : 200',
      'Loading --> Error : 4xx / 5xx',
      'Error --> Loading : retry()',
      'Ready --> [*]',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'component',
    name: { zh: '组件图', en: 'Component', ja: 'コンポーネント図', ko: '컴포넌트 다이어그램', ru: 'Диаграмма компонентов' },
    code: [
      '@startuml',
      'package "Frontend" {',
      '  [Web UI] as UI',
      '  [API Client] as API',
      '}',
      'package "Backend" {',
      '  [Jellykit Worker] as Worker',
      '  database "static assets" as Assets',
      '}',
      'UI --> API',
      'API --> Worker : /api/resolve',
      'Worker --> Assets : ASSETS.fetch()',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'usecase',
    name: { zh: '用例图', en: 'Use case', ja: 'ユースケース図', ko: '유스케이스 다이어그램', ru: 'Диаграмма вариантов использования' },
    code: [
      '@startuml',
      'left to right direction',
      'actor "Visitor" as V',
      'rectangle Jellykit {',
      '  usecase "Choose a tool" as UC1',
      '  usecase "Edit files locally" as UC2',
      '  usecase "Open navigation links" as UC3',
      '}',
      'V --> UC1',
      'V --> UC2',
      'V --> UC3',
      '@enduml',
    ].join('\n'),
  },
  {
    id: 'mindmap',
    name: { zh: '思维导图', en: 'Mind map', ja: 'マインドマップ', ko: '마인드맵', ru: 'Интеллект-карта' },
    code: [
      '@startmindmap',
      '* Jellykit',
      '** Images',
      '** PDF',
      '** Developer',
      '*** PlantUML',
      '** Navigation',
      '@endmindmap',
    ].join('\n'),
  },
  {
    id: 'gantt',
    name: { zh: '甘特图', en: 'Gantt', ja: 'ガントチャート', ko: '간트 차트', ru: 'Диаграмма Ганта' },
    code: [
      '@startgantt',
      'Project starts 2026-01-01',
      '[Design] as [D] lasts 5 days',
      '[Develop] as [Dev] lasts 10 days',
      '[Deploy] as [Deploy] lasts 2 days',
      '[D] then [Dev]',
      '[Dev] then [Deploy]',
      '@endgantt',
    ].join('\n'),
  },
];

export function plantumlTemplateName(template: PlantUmlTemplate, locale: string): string {
  return (template.name as unknown as Record<string, string | undefined>)[locale] ?? template.name.en;
}
