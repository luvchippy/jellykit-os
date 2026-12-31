'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps } from '@/components/toolkit';
import { useWindowFileDrop, type DroppedFile } from '@/components/useWindowFileDrop';
import {
  ARCHIVE_FORMATS, createArchive,
  type ArchiveCreateFormat, type ArchiveFormatInfo,
} from '@/lib/archive-engine';

interface DraftFile {
  id: string;
  path: string;
  size: number;
  data: Uint8Array;
}

let seq = 0;
function nextId() { seq += 1; return 'f' + seq + '-' + Math.random().toString(36).slice(2, 7); }

function uniquePath(path: string, taken: Set<string>): string {
  if (!taken.has(path)) return path;
  const slash = path.lastIndexOf('/');
  const dir = slash >= 0 ? path.slice(0, slash + 1) : '';
  const base = path.slice(slash + 1);
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : '';
  let i = 1;
  let next = `${dir}${stem} (${i})${ext}`;
  while (taken.has(next)) { i += 1; next = `${dir}${stem} (${i})${ext}`; }
  return next;
}

const FORMAT_MIME: Record<ArchiveCreateFormat, string> = {
  zip: 'application/zip', '7z': 'application/x-7z-compressed', tar: 'application/x-tar', 'tar.gz': 'application/gzip', gz: 'application/gzip',
};

/** Archive creator: multiple formats, drag & drop anywhere on the window, folders supported. */
export default function ZipCreatePage({ locale }: PageProps) {
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const [items, setItems] = useState<DraftFile[]>([]);
  const [format, setFormat] = useState<ArchiveCreateFormat>('zip');
  const [level, setLevel] = useState(6);
  const [baseName, setBaseName] = useState('archive');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; name: string; ext: string; format: ArchiveCreateFormat; rawSize: number; count: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = folderInputRef.current;
    if (input) { input.setAttribute('webkitdirectory', ''); input.setAttribute('directory', ''); }
  }, []);

  const addFiles = useCallback(async (picked: DroppedFile[]) => {
    if (picked.length === 0) return;
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const loaded: DraftFile[] = [];
      for (const item of picked) {
        const buf = await item.file.arrayBuffer();
        loaded.push({ id: nextId(), path: item.path || item.file.name, size: item.file.size, data: new Uint8Array(buf) });
      }
      setItems((prev) => {
        const taken = new Set(prev.map((x) => x.path));
        const next = [...prev];
        for (const file of loaded) {
          const path = uniquePath(file.path, taken);
          taken.add(path);
          next.push({ ...file, path });
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const dragging = useWindowFileDrop((files) => { void addFiles(files); });

  const total = useMemo(() => items.reduce((sum, f) => sum + f.size, 0), [items]);
  const meta: ArchiveFormatInfo = ARCHIVE_FORMATS.find((f) => f.id === format) ?? ARCHIVE_FORMATS[0];
  const actualExt = format === 'gz' && items.length > 1 ? 'tar.gz' : meta.ext;
  const outputName = (baseName.trim() || 'archive') + '.' + actualExt;

  const changeFormat = (next: ArchiveCreateFormat) => {
    setFormat(next);
    setResult(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    setResult(null);
  };

  const clearAll = () => {
    setItems([]);
    setResult(null);
    setError('');
  };

  const build = async () => {
    if (items.length === 0 || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const created = await createArchive(format, items.map((item) => ({ path: item.path, data: item.data })), level);
      const blob = new Blob([created.bytes as unknown as BlobPart], { type: created.mime || FORMAT_MIME[created.format] });
      const name = (baseName.trim() || 'archive') + '.' + created.ext;
      setResult({ blob, name, ext: created.ext, format: created.format, rawSize: total, count: items.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const title = toolTitle(TOOL_MAP.get('zip-create')!, locale);
  const ratio = result && result.rawSize > 0 ? Math.round((1 - result.blob.size / result.rawSize) * 100) : 0;
  const statusText = error
    ? error
    : busy
      ? c.running
      : result
        ? `${result.name} · ${formatBytes(result.blob.size)} · ${result.count} ${t('个文件', 'files')}`
        : items.length
          ? `${items.length} ${t('个文件', 'files')} · ${formatBytes(total)} · ${format.toUpperCase()}`
          : t('把文件或文件夹拖到窗口任意位置开始压缩', 'Drop files or folders anywhere in the window to start');

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={!items.length || busy} onClick={() => void build()}>{busy ? c.running : t('开始压缩', 'Build archive')}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!result} onClick={() => { if (result) downloadBlob(result.blob, result.name); }}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={error ? 'error' : result ? 'ok' : undefined} aria-hidden />
        {statusText}
      </WorkspaceStatus>
      <div className="ws-main">
        {dragging && (
          <div className="archive-drop-overlay" aria-hidden>
            <div className="archive-drop-card">
              <Icon name="upload" size={34} />
              <strong>{t('松开鼠标，添加文件到压缩包', 'Drop to add files to the archive')}</strong>
              <span>{t('支持一次拖入多个文件或整个文件夹', 'Drop multiple files or a whole folder at once')}</span>
            </div>
          </div>
        )}
        <div className={'ws-panes' + (items.length === 0 ? ' ws-panes--single' : '')}>
          <WsPanel
            className={items.length === 0 ? 'ws-panel--upload' : ''}
            title={items.length ? t('待压缩文件', 'Files to compress') : title}
            meta={items.length ? `${items.length} · ${formatBytes(total)}` : undefined}
            tools={items.length ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={clearAll}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (items.length === 0 ? ' ws-drop-body--hero' : '')}>
              {items.length === 0 ? (
                <DropZone
                  accept="*/*"
                  multiple
                  label={t('把文件或文件夹拖到窗口任意位置，或点击选择', 'Drop files or folders anywhere in the window, or click to choose')}
                  hint={t('支持批量文件与文件夹；所有压缩都在浏览器本地完成，不会上传', 'Batch files and folders supported; compression runs locally in your browser')}
                  onFiles={(picked) => { void addFiles(picked.map((file) => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name }))); }}
                />
              ) : (
                <div className="tk-actions-row">
                  <button className="btn" type="button" onClick={() => fileInputRef.current?.click()}>
                    <Icon name="plus" size={14} />{t('添加文件', 'Add files')}
                  </button>
                  <button className="btn" type="button" onClick={() => folderInputRef.current?.click()}>
                    <Icon name="folder" size={14} />{t('添加文件夹', 'Add folder')}
                  </button>
                  <span className="hint" style={{ marginInlineStart: 'auto' }}>{t('也可以把文件拖到窗口任意位置', 'Or drop files anywhere in the window')}</span>
                </div>
              )}
              {items.length > 0 && (
                <div className="ws-filelist">
                  {items.map((file, i) => (
                    <div className="ws-file-row" key={file.id}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} /><span title={file.path}>{file.path}</span></span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => removeItem(file.id)}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>

          {items.length > 0 && (
            <WsPanel title={t('压缩结果', 'Archive result')} meta={result ? formatBytes(result.blob.size) : busy ? c.running : undefined}>
              {result ? (
                <div className="ws-result-pad ws-result-stack">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{result.name}</strong><p>{formatBytes(result.blob.size)} · {result.count} {t('个文件', 'files')} · {result.format.toUpperCase()}</p></div>
                  </div>
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{t('文件数', 'Files')}</span><strong>{result.count}</strong></div>
                    <div className="tk-result-tile"><span>{ratio >= 0 ? t('压缩率', 'Saved') : t('体积变化', 'Size change')}</span><strong>{ratio >= 0 ? `${ratio}%` : `+${-ratio}%`}</strong></div>
                    <div className="tk-result-tile"><span>{t('原始大小', 'Original')}</span><strong>{formatBytes(result.rawSize)}</strong></div>
                    <div className="tk-result-tile"><span>{t('压缩后', 'Compressed')}</span><strong>{formatBytes(result.blob.size)}</strong></div>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(result.blob, result.name)}>
                    <Icon name="download" size={14} />{c.download} {result.name}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="folder" title={busy ? c.running : c.emptyResultTitle} body={t('在右侧选择格式后点击「开始压缩」，结果会显示在这里。', 'Pick a format on the right and press Build; the archive appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>

      <input ref={fileInputRef} type="file" multiple className="sr-only" aria-label={t('选择要压缩的文件', 'Choose files to compress')} onChange={(e) => {
        const list = Array.from(e.target.files ?? []).map((file) => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name }));
        if (list.length) void addFiles(list);
        e.target.value = '';
      }} />
      <input ref={folderInputRef} type="file" multiple className="sr-only" aria-label={t('选择要压缩的文件夹', 'Choose a folder to compress')} onChange={(e) => {
        const list = Array.from(e.target.files ?? []).map((file) => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name }));
        if (list.length) void addFiles(list);
        e.target.value = '';
      }} />

      <WsAside label={c.options}>
        <WsSection title={t('压缩设置', 'Archive settings')}>
          <div className="archive-format-grid" role="group" aria-label={t('压缩格式', 'Archive format')}>
            {ARCHIVE_FORMATS.map((info) => (
              <button key={info.id} type="button" className="archive-format-btn" data-active={format === info.id} onClick={() => changeFormat(info.id)}>
                <strong>{info.label}</strong>
                <span>{info.id === 'zip' ? t('通用', 'Universal') : info.id === '7z' ? t('高压缩', 'Smallest') : info.id === 'tar' ? t('打包', 'Pack') : info.id === 'tar.gz' ? t('Linux 常用', 'Linux') : t('单文件', 'Single')}</span>
              </button>
            ))}
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{t(meta.note.zh, meta.note.en)}</p>
          <div className="ws-fields" style={{ marginTop: 12 }}>
            <label className="ws-field">
              <span className="ws-field-label">{t('压缩包名称', 'Archive name')}</span>
              <div className="archive-name-row">
                <input className="ws-input" value={baseName} onChange={(e) => { setBaseName(e.target.value); setResult(null); }} placeholder="archive" aria-label={t('压缩包名称', 'Archive name')} />
                <span className="archive-name-ext">.{actualExt}</span>
              </div>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{t('压缩级别', 'Compression level')}<b>{level}</b></span>
              <input className="ws-range" type="range" min={0} max={9} step={1} value={level} onChange={(e) => { setLevel(Number(e.target.value)); setResult(null); }} aria-label={t('压缩级别', 'Compression level')} />
              <small>{t('0 = 仅打包不压缩，9 = 最高压缩率（较慢）', '0 = store only, 9 = maximum compression (slower)')}</small>
            </label>
          </div>
          {format === 'gz' && items.length > 1 && (
            <p className="ws-aside-hint" style={{ marginTop: 8 }}>{t('GZ 一次只能压缩一个文件，已自动改为 TAR.GZ。', 'GZ holds a single file, so multiple files are packed as TAR.GZ.')}</p>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length || busy} onClick={() => void build()}>
            <Icon name="layers" size={14} />{busy ? c.running : t('开始压缩', 'Build archive')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!result} onClick={() => { if (result) downloadBlob(result.blob, result.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
          {error && <div className="notice" data-tone="error">{error}</div>}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{t('支持 ZIP、7Z、TAR、TAR.GZ、GZ；使用 7-Zip WASM 在本机浏览器内压缩，文件不会上传。', 'Supports ZIP, 7Z, TAR, TAR.GZ and GZ using 7-Zip WASM locally in this browser; files are never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
