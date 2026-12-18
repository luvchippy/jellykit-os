export type FieldType =
  | 'select' | 'number' | 'text' | 'textarea' | 'checkbox' | 'color' | 'range';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  default?: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  help?: string;
}

export interface RunCtx {
  text: string;
  files: File[];
  opts: Record<string, string | number | boolean>;
}

export interface OutFile {
  name: string;
  blob: Blob;
}

export interface RunResult {
  text?: string;
  html?: string;
  images?: string[];
  files?: OutFile[];
  note?: string;
  tone?: 'ok' | 'warn' | 'error';
}

export interface Spec {
  /** What the tool consumes. */
  input: 'text' | 'file' | 'files' | 'none';
  accept?: string;
  multiple?: boolean;
  /** Default textarea content so tools are usable instantly. */
  sample?: string;
  fields?: FieldDef[];
  /** How to present the result. */
  output?: 'text' | 'files' | 'html' | 'image' | 'none';
  run: (ctx: RunCtx) => RunResult | Promise<RunResult>;
}

export const opt = (ctx: RunCtx, key: string, fallback: string): string => {
  const value = ctx.opts[key];
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : fallback;
};

export const num = (ctx: RunCtx, key: string, fallback: number): number => {
  const value = Number(ctx.opts[key]);
  return Number.isFinite(value) ? value : fallback;
};

export const bool = (ctx: RunCtx, key: string): boolean => Boolean(ctx.opts[key]);
