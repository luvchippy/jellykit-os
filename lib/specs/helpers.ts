import type { FieldDef, RunResult, Spec } from '@/lib/runner/types';

export const f = {
  select: (key: string, label: string, options: [string, string][], def?: string): FieldDef => ({ key, label, type: 'select', options: options.map(([value, text]) => ({ value, label: text })), default: def ?? options[0][0] }),
  num: (key: string, label: string, def: number, min?: number, max?: number, step = 1): FieldDef => ({ key, label, type: 'number', default: def, min, max, step }),
  text: (key: string, label: string, def = ''): FieldDef => ({ key, label, type: 'text', default: def }),
  area: (key: string, label: string, def = ''): FieldDef => ({ key, label, type: 'textarea', default: def }),
  check: (key: string, label: string, def = false): FieldDef => ({ key, label, type: 'checkbox', default: def }),
  range: (key: string, label: string, def: number, min = 0, max = 100, step = 1): FieldDef => ({ key, label, type: 'range', default: def, min, max, step }),
  color: (key: string, label: string, def = '#0b1f66'): FieldDef => ({ key, label, type: 'color', default: def }),
};

export const textSpec = (sample: string, run: Spec['run'], fields?: FieldDef[]): Spec => ({ input: 'text', sample, fields, output: 'text', run });

export const fileSpec = (accept: string, run: Spec['run'], fields?: FieldDef[], multiple = false): Spec => ({ input: multiple ? 'files' : 'file', accept, multiple, fields, output: 'files', run });

export const runSpec = (run: Spec['run'], fields?: FieldDef[]): Spec => ({ input: 'none', fields, output: 'text', run });

export const out = (text: string, note?: string): RunResult => ({ text, note });

export const csvTable = (rows: string[][], sep = ' | '): string => rows.map((r) => r.join(sep)).join('\n');
