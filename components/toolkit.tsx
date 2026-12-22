'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { FieldDef, RunResult, Spec } from '@/lib/runner/types';
import type { Locale } from '@/lib/i18n';
import { TOOL_MAP } from '@/lib/registry';
import { loadSpec } from '@/lib/spec-loader';
import { copyText, downloadBlob } from '@/lib/format';
import { specText } from '@/lib/spec-i18n';
import { wsCopy, type WsCopy } from '@/lib/ws-copy';
import { Icon } from './icons';
import { WorkspaceActions, WorkspaceStatus, WsSwitch } from './Workspace';

export interface PageProps {
  locale: Locale;
}

export type OptValue = string | number | boolean;

export interface ToolEngine {
  id: string;
  spec: Spec | null;
  missing: boolean;
  text: string;
  setText: (value: string) => void;
  files: File[];
  setFiles: (files: File[]) => void;
  addFiles: (files: File[]) => void;
  opts: Record<string, OptValue>;
  setOpt: (key: string, value: OptValue) => void;
  field: (key: string) => FieldDef | undefined;
  result: RunResult | null;
  busy: boolean;
  error: string;
  run: () => Promise<void>;
  clear: () => void;
  reset: () => void;
  copyResult: () => Promise<boolean>;
  downloadResult: () => void;
  copied: boolean;
  hasResult: boolean;
}

function defaultOpts(spec: Spec | null): Record<string, OptValue> {
  const init: Record<string, OptValue> = {};
  for (const f of spec?.fields ?? []) {
    init[f.key] = f.default ?? (f.type === 'checkbox' ? false : f.type === 'color' ? '#3554f5' : f.type === 'number' || f.type === 'range' ? (f.min ?? 0) : f.options?.[0]?.value ?? '');
  }
  return init;
}

/**
 * Loads one tool's engine and keeps its input/output state. Pages own their layout;
 * this hook only owns the mechanics (loading, debounced run, copy, download).
 */
export function useTool(id: string, options: { auto?: boolean } = {}): ToolEngine {
  const auto = options.auto !== false;
  const [spec, setSpec] = useState<Spec | null>(null);
  const [missing, setMissing] = useState(false);
  const [text, setTextState] = useState('');
  const [files, setFilesState] = useState<File[]>([]);
  const [opts, setOpts] = useState<Record<string, OptValue>>({});
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const runId = useRef(0);

  useEffect(() => {
    let alive = true;
    setSpec(null);
    setMissing(false);
    setResult(null);
    setError('');
    setBusy(false);
    setTextState('');
    setFilesState([]);
    runId.current += 1;
    const tool = TOOL_MAP.get(id);
    if (!tool) { setMissing(true); return; }
    loadSpec(id, tool.category)
      .then((next) => {
        if (!alive) return;
        if (!next) { setMissing(true); return; }
        setTextState(next.sample ?? '');
        setOpts(defaultOpts(next));
        setSpec(next);
      })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [id]);

  const run = useCallback(async () => {
    if (!spec) return;
    const mine = ++runId.current;
    setBusy(true);
    setError('');
    try {
      const out = await spec.run({ text, files, opts });
      if (mine === runId.current) setResult(out);
    } catch (e) {
      if (mine === runId.current) {
        setResult(null);
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (mine === runId.current) setBusy(false);
    }
  }, [spec, text, files, opts]);

  useEffect(() => {
    if (!spec || !auto) return;
    if (spec.input === 'text' && !text.trim()) {
      runId.current += 1;
      setResult(null);
      setError('');
      setBusy(false);
      return;
    }
    if ((spec.input === 'file' || spec.input === 'files') && files.length === 0) {
      runId.current += 1;
      setResult(null);
      setError('');
      setBusy(false);
      return;
    }
    const timer = window.setTimeout(() => { void run(); }, spec.input === 'text' ? 160 : 220);
    return () => window.clearTimeout(timer);
  }, [spec, auto, text, files, opts, run]);

  const clear = useCallback(() => {
    runId.current += 1;
    if (spec?.input === 'text') setTextState('');
    if (spec?.input === 'file' || spec?.input === 'files') setFilesState([]);
    setResult(null);
    setError('');
    setBusy(false);
  }, [spec]);

  const reset = useCallback(() => {
    runId.current += 1;
    setTextState(spec?.sample ?? '');
    setFilesState([]);
    setOpts(defaultOpts(spec));
    setResult(null);
    setError('');
    setBusy(false);
  }, [spec]);

  const copyResult = useCallback(async () => {
    if (result?.text === undefined) return false;
    const ok = await copyText(result.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
    return ok;
  }, [result]);

  const downloadResult = useCallback(() => {
    if (!result) return;
    if (result.files?.length) { result.files.forEach((f) => downloadBlob(f.blob, f.name)); return; }
    if (result.text !== undefined) { downloadBlob(new Blob([result.text], { type: 'text/plain;charset=utf-8' }), id + '.txt'); return; }
    if (result.images?.length) {
      const a = document.createElement('a');
      a.href = result.images[0];
      a.download = id + '.png';
      a.click();
      return;
    }
    if (result.html) downloadBlob(new Blob([result.html], { type: 'text/html;charset=utf-8' }), id + '.html');
  }, [id, result]);

  const hasResult = Boolean(result && (result.text !== undefined || result.images?.length || result.files?.length || result.html || result.note));

  return {
    id,
    spec,
    missing,
    text,
    setText: setTextState,
    files,
    setFiles: setFilesState,
    addFiles: (picked) => setFilesState((prev) => [...prev, ...picked]),
    opts,
    setOpt: (key, value) => setOpts((prev) => ({ ...prev, [key]: value })),
    field: (key) => spec?.fields?.find((f) => f.key === key),
    result,
    busy,
    error,
    run,
    clear,
    reset,
    copyResult,
    downloadResult,
    copied,
    hasResult,
  };
}

/** One labelled control backed by a spec field, already localised. */
export function FieldControl({ tool, locale, name, className = '', label, hint }: {
  tool: ToolEngine;
  locale: Locale;
  name: string;
  className?: string;
  label?: string;
  hint?: string;
}) {
  const def = tool.field(name);
  if (!def) return null;
  const value = tool.opts[def.key] ?? def.default ?? (def.type === 'checkbox' ? false : '');
  const text = label ?? specText(locale, def.label);
  const help = hint ?? specText(locale, def.help);
  const placeholder = specText(locale, def.placeholder);

  if (def.type === 'checkbox') {
    return (
      <div className={className}>
        <WsSwitch checked={Boolean(value)} onChange={(next) => tool.setOpt(def.key, next)} label={text} hint={help || undefined} />
      </div>
    );
  }
  if (def.type === 'range') {
    return (
      <label className={'ws-field ' + className}>
        <span className="ws-field-label">{text}<b>{String(value)}</b></span>
        <input className="ws-range" type="range" min={def.min ?? 0} max={def.max ?? 100} step={def.step ?? 1} value={Number(value)} onChange={(e) => tool.setOpt(def.key, Number(e.target.value))} />
        {help && <small>{help}</small>}
      </label>
    );
  }
  if (def.type === 'select') {
    return (
      <label className={'ws-field ' + className}>
        <span className="ws-field-label">{text}</span>
        <select className="ws-select" value={String(value)} onChange={(e) => tool.setOpt(def.key, e.target.value)}>
          {(def.options ?? []).map((o) => <option key={o.value} value={o.value}>{specText(locale, o.label)}</option>)}
        </select>
        {help && <small>{help}</small>}
      </label>
    );
  }
  if (def.type === 'textarea') {
    return (
      <label className={'ws-field ' + className}>
        <span className="ws-field-label">{text}</span>
        <textarea className="ws-input ws-input-area" rows={4} value={String(value)} placeholder={placeholder || undefined} onChange={(e) => tool.setOpt(def.key, e.target.value)} />
        {help && <small>{help}</small>}
      </label>
    );
  }
  return (
    <label className={'ws-field ' + className}>
      <span className="ws-field-label">{text}</span>
      <input
        className={'ws-input' + (def.type === 'color' ? ' ws-color' : '')}
        type={def.type === 'number' ? 'number' : def.type === 'color' ? 'color' : 'text'}
        min={def.min}
        max={def.max}
        step={def.step}
        placeholder={placeholder || undefined}
        value={String(value)}
        onChange={(e) => tool.setOpt(def.key, def.type === 'number' ? Number(e.target.value) : e.target.value)}
      />
      {help && <small>{help}</small>}
    </label>
  );
}

/** Header actions (Apply / Copy / Export) that portal into the shared tool header. */
export function ToolActions({ tool, locale, apply = true, copy = true, export: showExport = true, children }: {
  tool: ToolEngine;
  locale: Locale;
  apply?: boolean;
  copy?: boolean;
  export?: boolean;
  children?: ReactNode;
}) {
  const c = wsCopy(locale);
  const canCopy = tool.result?.text !== undefined && tool.result.text !== '';
  return (
    <WorkspaceActions>
      {apply && (
        <button className="ws-act" type="button" onClick={() => void tool.run()} disabled={tool.busy || !tool.spec}>{tool.busy ? c.running : c.apply}</button>
      )}
      {copy && (
        <button className="ws-act ws-act-copy" type="button" onClick={() => void tool.copyResult()} disabled={!canCopy}>
          <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
        </button>
      )}
      {showExport && (
        <button className="ws-act ws-act-primary" type="button" onClick={tool.downloadResult} disabled={!tool.hasResult}>
          <Icon name="download" size={14} />{c.export}
        </button>
      )}
      {children}
    </WorkspaceActions>
  );
}

/** Bottom status line that portals into the shared workspace footer. */
export function ToolStatus({ tone, children }: { tone?: 'ok' | 'error' | 'warn'; children: ReactNode }) {
  return (
    <WorkspaceStatus>
      <i className="ws-status-dot" data-tone={tone} aria-hidden />{children}
    </WorkspaceStatus>
  );
}

/** Scrollable, centred page body (T5-style). */
export function Center({ children, wide = false, className = '' }: { children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className="ws-main ws-main--scroll">
      <div className={'tk-page' + (wide ? ' tk-page--wide' : '') + (className ? ' ' + className : '')}>{children}</div>
    </div>
  );
}

/** Bordered card with the same 40px header as the workspace panels. */
export function Card({ title, meta, tools, children, className = '', bodyClassName = '' }: {
  title?: ReactNode;
  meta?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={'tk-card ' + className}>
      {(title !== undefined || meta !== undefined || tools !== undefined) && (
        <header className="ws-panel-head">
          {title !== undefined && <h2 className="label ws-panel-title">{title}</h2>}
          {meta !== undefined && <span className="ws-panel-meta">{meta}</span>}
          {tools !== undefined && <div className="ws-panel-tools">{tools}</div>}
        </header>
      )}
      <div className={'tk-card-body ' + bodyClassName}>{children}</div>
    </section>
  );
}

export function ToolLoading() {
  return <div className="ws-main"><div className="ws-empty"><span className="ws-empty-icon"><Icon name="layers" size={22} /></span><strong>…</strong></div></div>;
}

/** Compact result row: label on the left, value in mono, optional copy button. */
export function ResultRow({ label, value, mono = true }: { label: ReactNode; value: ReactNode; mono?: boolean }) {
  return (
    <div className="tk-result-row">
      <span>{label}</span>
      <strong className={mono ? 'mono' : undefined}>{value}</strong>
    </div>
  );
}

/** Multi-line result block. */
export function ResultPre({ children }: { children: ReactNode }) {
  return <pre className="tk-pre">{children}</pre>;
}

export function FieldGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={'tk-form' + (cols === 3 ? ' tk-form--3' : '')}>{children}</div>;
}

export function CopyIconButton({ onClick, label, done = false, disabled = false }: { onClick: () => void; label: string; done?: boolean; disabled?: boolean }) {
  return (
    <button className="ws-icon-btn" type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick}>
      <Icon name={done ? 'check' : 'copy'} size={14} />
    </button>
  );
}

export type { WsCopy };
