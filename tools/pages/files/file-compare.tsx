'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ResultPre, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type DiffState = 'loading' | 'skipped' | number | null;

/** File Compare: byte-for-byte comparison of two files with hashes and the first differing offset. */
export default function FileComparePage({ locale }: PageProps) {
  const tool = useTool('file-compare');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const a = tool.files[0];
  const b = tool.files[1];
  const [firstDiff, setFirstDiff] = useState<DiffState>(null);

  useEffect(() => {
    if (!a || !b) { setFirstDiff(null); return; }
    let alive = true;
    const limit = 64 * 1024 * 1024;
    if (a.size > limit || b.size > limit) { setFirstDiff('skipped'); return; }
    setFirstDiff('loading');
    Promise.all([a.arrayBuffer(), b.arrayBuffer()])
      .then(([ba, bb]) => {
        if (!alive) return;
        const ua = new Uint8Array(ba);
        const ub = new Uint8Array(bb);
        const n = Math.min(ua.length, ub.length);
        let diff = -1;
        for (let i = 0; i < n; i++) { if (ua[i] !== ub[i]) { diff = i; break; } }
        if (diff < 0 && ua.length !== ub.length) diff = n;
        setFirstDiff(diff);
      })
      .catch(() => { if (alive) setFirstDiff('skipped'); });
    return () => { alive = false; };
  }, [a, b]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split('\n').filter(Boolean);
  const verdict = lines.length ? lines[lines.length - 1] : '';
  const hashLines = lines.filter((line) => /[0-9a-f]{64}$/.test(line));
  const hashes = hashLines.map((line) => { const m = line.match(/([0-9a-f]{64})$/); return m ? m[1] : ''; });
  const identical = verdict === 'Identical content';
  const hasFiles = tool.files.length > 0;
  const ready = Boolean(a && b);

  const pick = (picked: File[]) => {
    if (tool.files.length >= 2) tool.setFiles(picked.slice(0, 2));
    else tool.setFiles([...tool.files, ...picked].slice(0, 2));
  };

  const diffText = firstDiff === 'loading' ? c.running : firstDiff === 'skipped' ? t('文件较大，未逐字节扫描', 'File too large for byte scan') : firstDiff === null ? '—' : firstDiff < 0 ? t('所有字节一致', 'All bytes match') : '0x' + firstDiff.toString(16) + ' (' + firstDiff + ')';
  const status = tool.error ? tool.error : !hasFiles ? c.dropHint : tool.busy ? c.running : !ready ? tool.files.length + ' / 2 · ' + t('再添加一个文件即可比较', 'Add one more file to compare') : identical ? t('内容完全相同', 'Identical content') : t('内容不同', 'Different content');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : ready && out ? (identical ? 'ok' : 'warn') : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFiles ? 'ws-panel--upload' : ''}
            title={t('文件', 'Files')}
            meta={tool.files.length + ' / 2'}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept="*/*"
                multiple
                label={hasFiles ? t('选择两个文件（会替换当前文件）', 'Choose two files (replaces the current ones)') : t('拖入两个文件，或点击选择', 'Drop two files, or click to choose')}
                hint={t('逐字节比较两个文件的内容', 'Compare two files byte for byte')}
                onFiles={pick}
              />
              {hasFiles && (
                <div className="ws-filelist">
                  {tool.files.map((file, i) => (
                    <div className="ws-file-row" key={file.name + i}>
                      <span className="ws-file-name"><b className="ws-file-index">{String.fromCharCode(65 + i)}</b><Icon name="file-text" size={14} />{file.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => tool.setFiles(tool.files.filter((_, idx) => idx !== i))}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                  {!ready && (
                    <div className="ws-file-row" style={{ borderStyle: 'dashed', color: 'var(--ink-3)' }}>
                      <span className="ws-file-name"><b className="ws-file-index">{tool.files.length === 0 ? 'A' : 'B'}</b>{t('再添加一个文件即可比较', 'Add one more file to compare')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel title={t('比较结果', 'Comparison')} meta={ready && out ? (identical ? t('相同', 'Identical') : t('不同', 'Different')) : undefined}>
              {!ready ? (
                <WsEmpty icon="layers" title={t('还需要一个文件', 'One more file needed')} body={t('再添加一个文件即可比较', 'Add one more file to compare')} />
              ) : !out ? (
                <WsEmpty icon="layers" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              ) : (
                <div className="ws-result-pad ws-result-stack">
                  {identical ? (
                    <div className="ws-success-card">
                      <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                      <div><strong>{t('内容完全相同', 'Identical content')}</strong><p>{a?.name} = {b?.name}</p></div>
                    </div>
                  ) : (
                    <div className="notice" data-tone="error"><strong>{t('内容不同', 'Different content')}</strong></div>
                  )}
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                    <ResultRow label={t('文件 A', 'File A')} value={a?.name ?? '—'} mono={false} />
                    <ResultRow label={t('文件 B', 'File B')} value={b?.name ?? '—'} mono={false} />
                    <ResultRow label={t('大小', 'Size')} value={formatBytes(a?.size ?? 0) + ' / ' + formatBytes(b?.size ?? 0)} />
                    <ResultRow label="SHA-256 A" value={hashes[0] ?? '—'} />
                    <ResultRow label="SHA-256 B" value={hashes[1] ?? '—'} />
                    <ResultRow label={t('首个差异', 'First difference')} value={diffText} />
                  </div>
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                    <ResultPre>{out}</ResultPre>
                  </div>
                </div>
              )}
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}