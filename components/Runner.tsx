'use client';

import { useEffect, useRef, useState } from 'react';
import { downloadBlob } from '@/lib/format';
import type { FieldDef, RunCtx, RunResult, Spec } from '@/lib/runner/types';
import { DropZone } from './DropZone';
import { PdfPreview } from './PdfPreview';
import type { Locale } from '@/lib/i18n';

function Field({
  def,
  value,
  onChange,
}: {
  def: FieldDef;
  value: string | number | boolean;
  onChange: (v: string | number | boolean) => void;
}) {
  if (def.type === 'select') {
    return (
      <div className="field">
        <span>{def.label}</span>
        <select className="select" value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {(def.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
    );
  }
  if (def.type === 'checkbox') {
    return (
      <label className="row" style={{ gap: 7, fontSize: 12.5, fontWeight: 700, alignSelf: 'end', paddingBottom: 6 }}>
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {def.label}
      </label>
    );
  }
  if (def.type === 'range') {
    return (
      <div className="field">
        <span>{def.label} · {String(value)}</span>
        <input
          type="range"
          min={def.min ?? 0}
          max={def.max ?? 100}
          step={def.step ?? 1}
          value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    );
  }
  if (def.type === 'textarea') {
    return (
      <div className="field">
        <span>{def.label}</span>
        <textarea className="textarea" rows={3} value={String(value)} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  return (
    <div className="field">
      <span>{def.label}</span>
      <input
        className="input"
        type={def.type === 'number' ? 'number' : def.type === 'color' ? 'color' : 'text'}
        min={def.min}
        max={def.max}
        step={def.step}
        placeholder={def.placeholder}
        value={String(value)}
        onChange={(e) => onChange(def.type === 'number' ? Number(e.target.value) : e.target.value)}
      />
      {def.help && <span className="hint">{def.help}</span>}
    </div>
  );
}

export function Runner({ spec, locale, id }: { spec: Spec; locale: Locale; id: string }) {
  const zh = locale.startsWith('zh');
  const [text, setText] = useState(spec.sample ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [opts, setOpts] = useState<Record<string, string | number | boolean>>(() => {
    const init: Record<string, string | number | boolean> = {};
    for (const f of spec.fields ?? []) init[f.key] = f.default ?? (f.type === 'checkbox' ? false : f.type === 'color' ? '#3554f5' : f.type === 'number' || f.type === 'range' ? (f.min ?? 0) : f.options?.[0]?.value ?? '');
    return init;
  });
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      const ctx: RunCtx = { text, files, opts };
      const out = await spec.run(ctx);
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const runRef = useRef(run);
  runRef.current = run;

  // Ctrl/Cmd+Enter runs the tool from anywhere on the page, including the
  // result column, so the shortcut hint in the action row is not a lie.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        void runRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const textStats = (value: string) => {
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    return `${value.length} chars · ${words} words · ${value.split('\n').length} lines · ${new Blob([value]).size} B`;
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="grid-2">
        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          {spec.input === 'text' && (
            <div className="field">
              <span>{zh ? '输入' : 'Input'}</span>
              <textarea className="textarea" rows={12} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
            </div>
          )}
          {(spec.input === 'file' || spec.input === 'files') && (
            <div style={{ display: 'grid', gap: 8 }}>
              <DropZone
                accept={spec.accept}
                multiple={spec.multiple}
                label={zh ? '拖入文件，或点击选择' : 'Drop files, or click to choose'}
                onFiles={(picked) => setFiles(spec.input === 'file' ? [picked[0]] : [...files, ...picked])}
              />
              {files[0] && (spec.accept ?? '').includes('pdf') && <PdfPreview file={files[0]} />}
              {files.length > 0 && (
                <div style={{ display: 'grid', gap: 4 }}>
                  {files.map((f, i) => (
                    <div className="row card-flat" key={f.name + i} style={{ padding: '6px 9px', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                      <button className="btn" type="button" style={{ height: 26, fontSize: 11 }} onClick={() => setFiles(files.filter((_, idx) => idx !== i))}>
                        {zh ? '移除' : 'Remove'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {(spec.fields ?? []).length > 0 && (
            <div className="row" style={{ gap: 10, alignItems: 'end' }}>
              {(spec.fields ?? []).map((f) => (
                <div key={f.key} style={{ minWidth: 140, flex: '1 1 140px' }}>
                  <Field def={f} value={opts[f.key]} onChange={(v) => setOpts({ ...opts, [f.key]: v })} />
                </div>
              ))}
            </div>
          )}
          <div className="row">
            <button className="btn btn-primary" type="button" onClick={run} disabled={busy}>
              {busy ? (zh ? '处理中…' : 'Working…') : (zh ? '运行' : 'Run')}
            </button>
            <button className="btn" type="button" onClick={() => { setResult(null); setError(''); }}>
              {zh ? '清除结果' : 'Clear result'}
            </button>
            <span className="hint">{zh ? 'Ctrl+Enter 运行' : 'Ctrl+Enter runs'}</span>
            <span className="hint">{id}</span>
          </div>
          {error && <div className="notice" data-tone="error">{error}</div>}
        </div>

        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <div className="label">{zh ? '结果' : 'Result'}</div>
          {!result && <div className="notice">{zh ? '点击“运行”查看结果。' : 'Press Run to see the result.'}</div>}
          {result?.note && <div className="notice" data-tone={result.tone}>{result.note}</div>}
          {result?.text !== undefined && (
            <>
              <textarea className="textarea" rows={12} readOnly value={result.text} />
              <span className="hint">{textStats(result.text)}</span>
              <div className="row">
                <button className="btn" type="button" onClick={() => navigator.clipboard.writeText(result.text ?? '')}>
                  {zh ? '复制' : 'Copy'}
                </button>
                <button className="btn" type="button" onClick={() => downloadBlob(new Blob([result.text ?? ''], { type: 'text/plain' }), id + '.txt')}>
                  {zh ? '下载 .txt' : 'Download .txt'}
                </button>
              </div>
            </>
          )}
          {result?.images?.map((src, i) => (
            <img key={i} src={src} alt="result" className="preview" style={{ maxHeight: 320 }} />
          ))}
          {result?.html && <div className="preview" style={{ display: 'block' }} dangerouslySetInnerHTML={{ __html: result.html }} />}
          {result?.files?.map((f, i) => (
            <div className="row card-flat" key={i} style={{ padding: '8px 10px', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12.5 }}>{f.name}</span>
              <button className="btn" type="button" onClick={() => downloadBlob(f.blob, f.name)}>{zh ? '下载' : 'Download'}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
