'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { downloadBlob } from '@/lib/format';
import type { FieldDef, RunCtx, RunResult, Spec } from '@/lib/runner/types';
import { DropZone } from './DropZone';
import { PdfPreview } from './PdfPreview';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { codeLanguageForTool } from '@/lib/code-language';

const CodeEditor = dynamic(() => import('./CodeEditor').then((m) => m.CodeEditor), { ssr: false });
import { Icon } from './icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from './Workspace';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const charCount = (value: string) => [...value].length;

function Field({
  def,
  value,
  onChange,
  locale,
}: {
  def: FieldDef;
  value: string | number | boolean;
  onChange: (v: string | number | boolean) => void;
  locale: Locale;
}) {
  const label = specText(locale, def.label);
  const help = specText(locale, def.help);
  const placeholder = specText(locale, def.placeholder);
  if (def.type === 'checkbox') {
    return <WsSwitch checked={Boolean(value)} onChange={(next) => onChange(next)} label={label} hint={help || undefined} />;
  }
  if (def.type === 'range') {
    return (
      <label className="ws-field">
        <span className="ws-field-label">{label}<b>{String(value)}</b></span>
        <input
          className="ws-range"
          type="range"
          min={def.min ?? 0}
          max={def.max ?? 100}
          step={def.step ?? 1}
          value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>
    );
  }
  if (def.type === 'select') {
    return (
      <label className="ws-field">
        <span className="ws-field-label">{label}</span>
        <select className="ws-select" value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {(def.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>{specText(locale, o.label)}</option>
          ))}
        </select>
        {help && <small>{help}</small>}
      </label>
    );
  }
  if (def.type === 'textarea') {
    return (
      <label className="ws-field">
        <span className="ws-field-label">{label}</span>
        <textarea className="ws-input ws-input-area" rows={4} value={String(value)} placeholder={placeholder || undefined} onChange={(e) => onChange(e.target.value)} />
        {help && <small>{help}</small>}
      </label>
    );
  }
  return (
    <label className="ws-field">
      <span className="ws-field-label">{label}</span>
      <input
        className={'ws-input' + (def.type === 'color' ? ' ws-color' : '')}
        type={def.type === 'number' ? 'number' : def.type === 'color' ? 'color' : 'text'}
        min={def.min}
        max={def.max}
        step={def.step}
        placeholder={placeholder || undefined}
        value={String(value)}
        onChange={(e) => onChange(def.type === 'number' ? Number(e.target.value) : e.target.value)}
      />
      {help && <small>{help}</small>}
    </label>
  );
}

export function Runner({ spec, locale, id }: { spec: Spec; locale: Locale; id: string }) {
  const c = wsCopy(locale);
  const [text, setText] = useState(spec.sample ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [opts, setOpts] = useState<Record<string, string | number | boolean>>(() => {
    const init: Record<string, string | number | boolean> = {};
    for (const f of spec.fields ?? []) {
      init[f.key] = f.default ?? (f.type === 'checkbox' ? false : f.type === 'color' ? '#3554f5' : f.type === 'number' || f.type === 'range' ? (f.min ?? 0) : f.options?.[0]?.value ?? '');
    }
    return init;
  });
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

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

  // Text tools behave like the reference site: results follow the input.
  useEffect(() => {
    if (spec.input !== 'text') return;
    if (!text.trim()) {
      setResult(null);
      setError('');
      return;
    }
    const timer = setTimeout(() => { void runRef.current(); }, 180);
    return () => clearTimeout(timer);
  }, [text, opts, spec.input]);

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

  const copyResult = async () => {
    if (result?.text === undefined) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard can be blocked; the result textarea still lets people copy.
    }
  };

  const exportResult = () => {
    if (!result) return;
    if (result.files?.length) {
      result.files.forEach((f) => downloadBlob(f.blob, f.name));
      return;
    }
    if (result.text !== undefined) {
      downloadBlob(new Blob([result.text], { type: 'text/plain;charset=utf-8' }), id + '.txt');
      return;
    }
    if (result.images?.length) {
      const a = document.createElement('a');
      a.href = result.images[0];
      a.download = id + '.png';
      a.click();
      return;
    }
    if (result.html) downloadBlob(new Blob([result.html], { type: 'text/html;charset=utf-8' }), id + '.html');
  };

  const isFile = spec.input === 'file' || spec.input === 'files';
  const hasInput = spec.input !== 'none';
  const emptyUpload = isFile && files.length === 0;
  const codeLang = spec.input === 'text' ? codeLanguageForTool(id) : null;
  const resultText = result?.text ?? '';
  const hasResult = Boolean(result && (result.text !== undefined || result.images?.length || result.files?.length || result.html || result.note));

  const actions = (
    <WorkspaceActions>
      <button className="ws-act" type="button" onClick={run} disabled={busy}>
        {busy ? c.running : c.apply}
      </button>
      <button className="ws-act ws-act-copy" type="button" onClick={copyResult} disabled={result?.text === undefined}>
        <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
      </button>
      <button className="ws-act ws-act-primary" type="button" onClick={exportResult} disabled={!hasResult}>
        <Icon name="download" size={14} />{c.export}
      </button>
    </WorkspaceActions>
  );

  const status = (
    <WorkspaceStatus>
      <i className="ws-status-dot" data-tone={error ? 'error' : hasResult ? 'ok' : undefined} aria-hidden />
      {error
        ? error
        : spec.input === 'text'
          ? `${lineCount(result?.text ?? text)} ${c.lines} · ${charCount(result?.text ?? text)} ${c.chars}`
          : `${files.length} ${locale.startsWith('zh') ? '个文件' : locale === 'ja' ? 'ファイル' : locale === 'ko' ? '개 파일' : locale === 'ru' ? 'файлов' : 'files'}`}
    </WorkspaceStatus>
  );

  return (
    <>
      {actions}
      {status}
      <div className="ws-main">
        <div className={'ws-panes' + (!hasInput || emptyUpload ? ' ws-panes--single' : '')}>
          {hasInput && (
            <WsPanel
              title={c.input}
              meta={spec.input === 'text' ? `${lineCount(text)} ${c.lines}` : files.length > 0 ? `${files.length}` : undefined}
              tools={
                <>
                  {isFile && (
                    <button className="ws-icon-btn" type="button" title={c.inputPlaceholder} aria-label={c.inputPlaceholder} onClick={() => document.getElementById('dz-input')?.click()}>
                      <Icon name="upload" size={15} />
                    </button>
                  )}
                  {(spec.input === 'text' ? Boolean(text) : files.length > 0) && (
                    <button
                      className="ws-icon-btn"
                      type="button"
                      title={locale.startsWith('zh') ? '清空输入' : 'Clear input'}
                      aria-label={locale.startsWith('zh') ? '清空输入' : 'Clear input'}
                      onClick={() => { if (spec.input === 'text') setText(''); else setFiles([]); }}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  )}
                </>
              }
            >
              {spec.input === 'text' && (codeLang ? (
                <CodeEditor
                  value={text}
                  onChange={setText}
                  language={codeLang}
                  placeholder={c.inputPlaceholder}
                  ariaLabel={c.input}
                  className="ws-code-editor"
                />
              ) : (
                <textarea
                  className="ws-textarea"
                  aria-label={c.input}
                  placeholder={c.inputPlaceholder}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  spellCheck={false}
                  wrap="off"
                />
              ))}
              {isFile && (
                <div className={'ws-drop-body' + (emptyUpload ? ' ws-drop-body--hero' : '')}>
                  <DropZone
                    accept={spec.accept}
                    multiple={spec.input === 'files' || spec.multiple}
                    label={c.dropLabel}
                    hint={c.dropHint}
                    onFiles={(picked) => setFiles(spec.input === 'file' ? [picked[0]] : [...files, ...picked])}
                  />
                  {files.length > 0 && (
                    <div className="ws-filelist">
                      {files.map((f, i) => (
                        <div className="ws-file-row" key={f.name + i}>
                          <span className="ws-file-name"><Icon name="file-text" size={14} />{f.name}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))}>
                            {c.remove}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {files[0] && (spec.accept ?? '').includes('pdf') && <PdfPreview file={files[0]} />}
                </div>
              )}
              {spec.input === 'none' && <WsEmpty icon="sparkles" title={c.noInputTitle} body={c.noInputBody} />}
            </WsPanel>
          )}

          {!emptyUpload && (<WsPanel
            title={c.result}
            meta={hasResult ? `${lineCount(resultText)} ${c.lines}` : undefined}
            tools={
              <>
                {result?.text !== undefined && (
                  <button className="ws-icon-btn" type="button" title={c.copy} aria-label={c.copy} onClick={copyResult}>
                    <Icon name={copied ? 'check' : 'copy'} size={15} />
                  </button>
                )}
                {hasResult && (
                  <button className="ws-icon-btn" type="button" title={c.clearResult} aria-label={c.clearResult} onClick={() => { setResult(null); setError(''); }}>
                    <Icon name="trash" size={15} />
                  </button>
                )}
              </>
            }
          >
            {error ? (
              <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
            ) : !hasResult ? (
              <WsEmpty icon="sparkles" title={c.emptyResultTitle} body={c.emptyResultBody} />
            ) : (
              <>
                {result?.note && <div className="ws-result-note notice" data-tone={result.tone}>{result.note}</div>}
                {result?.text !== undefined && (codeLang ? (
                  <CodeEditor value={result.text} language={codeLang} readOnly wrap ariaLabel={c.result} className="ws-code-editor" />
                ) : (
                  <textarea className="ws-textarea" aria-label={c.result} readOnly value={result.text} spellCheck={false} wrap="off" />
                ))}
                {result?.images?.map((src, i) => (
                  <div className="ws-result-scroll" key={i}><img src={src} alt="result" className="preview" style={{ maxHeight: 300 }} /></div>
                ))}
                {result?.html && <div className="preview ws-result-scroll" style={{ display: 'block' }} dangerouslySetInnerHTML={{ __html: result.html }} />}
                {result?.files?.map((f, i) => (
                  <div className="ws-file-row ws-result-file" key={i}>
                    <span className="ws-file-name"><Icon name="file-text" size={14} />{f.name}</span>
                    <button className="btn ws-download-btn" type="button" onClick={() => downloadBlob(f.blob, f.name)}>{c.download}</button>
                  </div>
                ))}
                {result?.text !== undefined && (
                  <div className="ws-result-foot">
                    <span>{resultText.length} {c.chars} · {charCount(resultText)} {c.chars} · {lineCount(resultText)} {c.lines}</span>
                    <button className="ws-mini-btn" type="button" onClick={copyResult}><Icon name={copied ? 'check' : 'copy'} size={13} />{copied ? c.copied : c.copy}</button>
                  </div>
                )}
              </>
            )}
          </WsPanel>)}
        </div>
      </div>

      <WsAside label={c.options}>
        <WsSection title={c.options}>
          {(spec.fields ?? []).length === 0 ? (
            <p className="ws-aside-hint">{spec.input === 'text' ? c.emptyResultBody : c.noInputBody}</p>
          ) : (
            <div className="ws-fields">
              {(spec.fields ?? []).map((f) => (
                <Field key={f.key} def={f} value={opts[f.key]} onChange={(v) => setOpts({ ...opts, [f.key]: v })} locale={locale} />
              ))}
            </div>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-run-btn" type="button" onClick={run} disabled={busy}>
            <Icon name="play" size={14} />{busy ? c.running : c.run}
          </button>
          <button className="btn ws-btn-full" type="button" onClick={() => { setResult(null); setError(''); setCopied(false); }}>
            {c.clearResult}
          </button>
          {spec.sample && spec.input === 'text' && text !== spec.sample && (
            <button className="btn ws-btn-full" type="button" onClick={() => setText(spec.sample ?? '')}>{c.sample}</button>
          )}
          <p className="ws-kbd-hint"><kbd>Ctrl</kbd><kbd>Enter</kbd> {c.ctrlEnter}</p>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>{c.inputType}</dt><dd>{spec.input === 'text' ? (locale.startsWith('zh') ? '文本' : 'Text') : spec.input === 'none' ? '—' : spec.input === 'files' ? (locale.startsWith('zh') ? '多个文件' : 'Files') : (locale.startsWith('zh') ? '文件' : 'File')}</dd></div>
            <div><dt>{c.outputType}</dt><dd>{spec.output ?? (spec.run.length >= 0 ? 'auto' : 'auto')}</dd></div>
            <div><dt>ID</dt><dd className="mono">{id}</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
