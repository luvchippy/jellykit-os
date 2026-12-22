'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, formatBytes } from '@/lib/format';
import { sha } from '@/lib/ops/ids';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ALL_ALGOS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];

/** File Hash / Checksum: drop a file, show the selected digest from the engine plus every other algorithm, and verify against an expected checksum. */
export default function FileHashPage({ locale }: PageProps) {
  const tool = useTool('file-hash');
  const c = wsCopy(locale);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [computing, setComputing] = useState(false);
  const [target, setTarget] = useState('');
  const [copied, setCopied] = useState('');
  const file = tool.files[0];
  const algo = String(tool.opts.algo ?? 'SHA-256');

  useEffect(() => {
    let alive = true;
    if (!file) { setHashes({}); setComputing(false); return; }
    setComputing(true);
    (async () => {
      try {
        const buf = await file.arrayBuffer();
        const entries = await Promise.all(ALL_ALGOS.map(async (name) => [name, await sha(name, buf)] as const));
        if (alive) setHashes(Object.fromEntries(entries));
      } catch {
        if (alive) setHashes({});
      } finally {
        if (alive) setComputing(false);
      }
    })();
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const selected = hashes[algo] || tool.result?.text || '';
  const others = ALL_ALGOS.filter((name) => name !== algo).map((name) => ({ name, hex: hashes[name] ?? '' }));
  const expected = target.trim().toLowerCase();
  const match = expected && selected ? expected === selected.toLowerCase() : null;
  const error = tool.error || (tool.result?.tone === 'error' ? tool.result.text ?? '' : '');

  const copyOne = async (name: string, value: string) => {
    if (!value) return;
    if (await copyText(value)) {
      setCopied(name);
      window.setTimeout(() => setCopied(''), 1400);
    }
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={error ? 'error' : match === false ? 'error' : hasFile && selected ? 'ok' : undefined}>
        {error
          ? error
          : !hasFile
            ? c.dropHint
            : computing || tool.busy
              ? c.running
              : match === true
                ? `${uiText(locale, '校验和匹配', 'Checksum matches')} · ${algo}`
                : match === false
                  ? `${uiText(locale, '校验和不匹配', 'Checksum does not match')} · ${algo}`
                  : `${file?.name ?? ''} · ${algo} · ${formatBytes(file?.size ?? 0)}`}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={uiText(locale, '文件', 'File')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? '*/*'}
                label={hasFile ? uiText(locale, '换一个文件', 'Choose another file') : c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {hasFile && (
                <div className="tk-file-card">
                  <Icon name="file-text" size={16} />
                  <span>{file!.name}</span>
                  <small>{formatBytes(file!.size)}</small>
                </div>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={selected ? `${selected.length * 4} bits` : tool.busy ? c.running : undefined}
              tools={<CopyIconButton onClick={() => void copyOne(algo, selected)} label={copied === algo ? c.copied : c.copy} done={copied === algo} disabled={!selected} />}
            >
              {error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
              ) : (
                <div className="ws-result-pad ws-result-stack">
                  <div className="tk-result-tile tk-result-tile--wide">
                    <div className="tk-toolbar">
                      <span className="ws-panel-meta">{algo}</span>
                      <span className="tk-toolbar-end">
                        <CopyIconButton onClick={() => void copyOne(algo, selected)} label={copied === algo ? c.copied : c.copy} done={copied === algo} disabled={!selected} />
                      </span>
                    </div>
                    <strong className="mono" style={{ fontSize: 14, wordBreak: 'break-all' }}>{selected || (computing || tool.busy ? '…' : '—')}</strong>
                    <small>{selected ? `${selected.length * 4} bits` : ''}</small>
                  </div>
                  <label className="ws-field">
                    <span className="ws-field-label">{uiText(locale, '校验和比对', 'Verify checksum')}</span>
                    <input
                      className="ws-input"
                      type="text"
                      spellCheck={false}
                      placeholder={uiText(locale, '粘贴期望的哈希值…', 'Paste the expected hash…')}
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    />
                  </label>
                  {match !== null && (
                    <div className="notice" data-tone={match ? undefined : 'error'}>
                      {match ? uiText(locale, '校验和匹配', 'Checksum matches') : uiText(locale, '校验和不匹配', 'Checksum does not match')}
                    </div>
                  )}
                  <div className="tk-result-tile tk-result-tile--wide">
                    <span>{uiText(locale, '其他算法', 'Other algorithms')}</span>
                    {others.map((item, index) => (
                      <div
                        key={item.name}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderTop: index === 0 ? '0' : '1px solid var(--edge)' }}
                      >
                        <strong className="mono" style={{ fontSize: 11.5, width: 64, flex: 'none' }}>{item.name}</strong>
                        <span className="mono" style={{ fontSize: 11.5, flex: 1, minWidth: 0, wordBreak: 'break-all' }}>{item.hex || '…'}</span>
                        <CopyIconButton onClick={() => void copyOne(item.name, item.hex)} label={copied === item.name ? c.copied : c.copy} done={copied === item.name} disabled={!item.hex} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Algorithm')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="algo" />
          </div>
          <p className="ws-aside-hint">{uiText(locale, '主结果使用所选算法；其余算法也会在本机一并计算。', 'The main digest uses the selected algorithm; the remaining algorithms are computed locally too.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!selected} onClick={() => void copyOne(algo, selected)}>
            <Icon name={copied === algo ? 'check' : 'copy'} size={14} />{copied === algo ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!tool.result?.text} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '哈希通过 Web Crypto 在本机计算，文件不会上传。', 'Hashes are computed locally with Web Crypto; the file is never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
