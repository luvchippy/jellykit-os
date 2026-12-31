'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeBlock } from '@/components/CodeBlock';
import { DropZone } from '@/components/DropZone';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps } from '@/components/toolkit';
import { useWindowFileDrop } from '@/components/useWindowFileDrop';
import {
  archiveExtensionOf, createArchive, extractArchive, isSupportedArchiveName,
  type ArchiveEntry, type ExtractedArchive,
} from '@/lib/archive-engine';
import { decodeArchiveText, previewInfoFor, parseDelimitedPreview, type PreviewInfo } from '@/lib/archive-preview';

const ACCEPT = '.zip,.zipx,.7z,.rar,.tar,.gz,.tgz,.bz2,.tbz2,.xz,.txz,.cab,.iso,.wim,.jar,.apk,.epub,.docx,.xlsx,.pptx,.odt,.ods,.odp,.cbz,.cbr,.z,.lzma,.zst';

function hexPreview(data: Uint8Array, max = 512): string {
  const slice = data.subarray(0, max);
  const lines: string[] = [];
  for (let i = 0; i < slice.length; i += 16) {
    const row = slice.subarray(i, Math.min(slice.length, i + 16));
    const hex = Array.from(row).map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = Array.from(row).map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    lines.push(i.toString(16).padStart(6, '0') + '  ' + hex.padEnd(48, ' ') + '  ' + ascii);
  }
  return lines.join('\n');
}

function kindIcon(info: PreviewInfo): string {
  if (info.kind === 'image') return 'image';
  if (info.kind === 'audio' || info.kind === 'video' || info.kind === 'pdf') return 'play';
  return 'file-text';
}

function EntryPreview({ entry, locale }: { entry: ArchiveEntry; locale: PageProps['locale'] }) {
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const info = useMemo(() => previewInfoFor(entry.path), [entry.path]);
  const [mediaUrl, setMediaUrl] = useState('');
  const needsUrl = info.kind === 'image' || info.kind === 'audio' || info.kind === 'video' || info.kind === 'pdf';

  useEffect(() => {
    if (!needsUrl) { setMediaUrl(''); return; }
    const blob = new Blob([entry.data as unknown as BlobPart], { type: info.mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    setMediaUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [entry, info, needsUrl]);

  const decoded = useMemo(() => {
    if (needsUrl) return null;
    return decodeArchiveText(entry.data);
  }, [entry, needsUrl]);

  const markdownHtml = useMemo(() => {
    if (info.kind !== 'markdown' || !decoded) return '';
    try {
      const raw = marked.parse(decoded.text, { async: false, gfm: true, breaks: true }) as string;
      return DOMPurify.sanitize(raw);
    } catch {
      return '';
    }
  }, [decoded, info.kind]);

  const jsonText = useMemo(() => {
    if (info.kind !== 'json' || !decoded) return '';
    try { return JSON.stringify(JSON.parse(decoded.text), null, 2); } catch { return decoded.text; }
  }, [decoded, info.kind]);

  const csvRows = useMemo(() => {
    if (info.kind !== 'csv' || !decoded) return [];
    const ext = entry.path.toLowerCase();
    return parseDelimitedPreview(decoded.text, ext.endsWith('.tsv') ? '\t' : ',');
  }, [decoded, info.kind, entry.path]);

  if (info.kind === 'image') {
    return <div className="archive-preview-media">{mediaUrl ? <img src={mediaUrl} alt={entry.name} /> : null}</div>;
  }
  if (info.kind === 'audio') {
    return (
      <div className="archive-preview-media archive-preview-audio">
        <Icon name="play" size={28} />
        {mediaUrl ? <audio controls src={mediaUrl} preload="metadata" /> : null}
        <span>{entry.name}</span>
      </div>
    );
  }
  if (info.kind === 'video') {
    return <div className="archive-preview-media">{mediaUrl ? <video controls src={mediaUrl} preload="metadata" /> : null}</div>;
  }
  if (info.kind === 'pdf') {
    return (
      <div className="archive-preview-media archive-preview-pdf">
        {mediaUrl ? <iframe src={mediaUrl} title={entry.name} /> : null}
        <a className="btn" href={mediaUrl || undefined} target="_blank" rel="noreferrer"><Icon name="external" size={14} />{t('在新标签页打开 PDF', 'Open PDF in a new tab')}</a>
      </div>
    );
  }
  if (!decoded) return null;

  if (info.kind === 'markdown') {
    return (
      <div className="archive-preview-scroll">
        <div className="archive-markdown" dangerouslySetInnerHTML={{ __html: markdownHtml }} />
        {decoded.truncated && <p className="ws-aside-hint">{t('文件较大，仅预览前 512 KB。', 'Large file: only the first 512 KB is previewed.')}</p>}
      </div>
    );
  }
  if (info.kind === 'html') {
    return (
      <div className="archive-preview-scroll">
        <iframe className="archive-html-frame" sandbox="" srcDoc={decoded.text} title={entry.name} />
        <p className="ws-aside-hint">{t('HTML 在隔离沙箱中渲染，脚本不会运行。', 'HTML is rendered in a sandboxed frame; scripts are disabled.')}</p>
      </div>
    );
  }
  if (info.kind === 'json') {
    return (
      <div className="archive-preview-scroll">
        <CodeBlock code={jsonText} language="json" title={entry.path} copyLabel={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
        {decoded.truncated && <p className="ws-aside-hint">{t('文件较大，仅预览前 512 KB。', 'Large file: only the first 512 KB is previewed.')}</p>}
      </div>
    );
  }
  if (info.kind === 'csv' && csvRows.length > 0) {
    return (
      <div className="archive-preview-scroll">
        <div className="archive-table-wrap">
          <table className="archive-table">
            <tbody>
              {csvRows.map((row, r) => (
                <tr key={r} className={r === 0 ? 'archive-table-head' : undefined}>
                  {row.map((cell, c) => (r === 0 ? <th key={c}>{cell}</th> : <td key={c}>{cell}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {decoded.truncated && <p className="ws-aside-hint">{t('文件较大，仅预览前 512 KB。', 'Large file: only the first 512 KB is previewed.')}</p>}
      </div>
    );
  }
  if (info.kind === 'code' || info.kind === 'text' || info.kind === 'csv') {
    if (decoded.binary) return <BinaryPreview data={entry.data} locale={locale} />;
    return (
      <div className="archive-preview-scroll">
        <CodeBlock code={decoded.text} language={info.lang || 'plaintext'} title={entry.path} copyLabel={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
        {decoded.truncated && <p className="ws-aside-hint">{t('文件较大，仅预览前 512 KB。', 'Large file: only the first 512 KB is previewed.')}</p>}
      </div>
    );
  }
  if (!decoded.binary && decoded.text.trim()) {
    return (
      <div className="archive-preview-scroll">
        <CodeBlock code={decoded.text} language="plaintext" title={entry.path} copyLabel={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
      </div>
    );
  }
  return <BinaryPreview data={entry.data} locale={locale} />;
}

function BinaryPreview({ data, locale }: { data: Uint8Array; locale: PageProps['locale'] }) {
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  return (
    <div className="archive-binary">
      <p className="ws-aside-hint">{t('二进制文件，不提供直接内容预览；下方为文件头十六进制视图。', 'Binary file — no direct preview; showing a hex view of the file header.')}</p>
      <pre className="archive-hex">{hexPreview(data)}</pre>
    </div>
  );
}

/** Archive reader: extracts almost any archive online, lists every entry and previews files in-browser. */
export default function ZipToolPage({ locale }: PageProps) {
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const [archiveName, setArchiveName] = useState('');
  const [extracted, setExtracted] = useState<ExtractedArchive | null>(null);
  const [selectedPath, setSelectedPath] = useState('');
  const [filter, setFilter] = useState('');
  const [limit, setLimit] = useState(150);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadedBytes, setLoadedBytes] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadId = useRef(0);

  const loadArchiveFile = useCallback(async (file: File) => {
    const mine = ++loadId.current;
    setBusy(true);
    setError('');
    setExtracted(null);
    setSelectedPath('');
    setChecked(new Set());
    setFilter('');
    setLimit(150);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await extractArchive(file.name, bytes);
      if (mine !== loadId.current) return;
      setExtracted(result);
      setArchiveName(file.name);
      setLoadedBytes(bytes.byteLength);
      setChecked(new Set(result.entries.map((entry) => entry.path)));
      setSelectedPath(result.entries[0]?.path ?? '');
    } catch (err) {
      if (mine !== loadId.current) return;
      setError(err instanceof Error ? err.message : String(err));
      setArchiveName(file.name);
    } finally {
      if (mine === loadId.current) setBusy(false);
    }
  }, []);

  const dragging = useWindowFileDrop((files) => {
    if (busy) return;
    const pick = files.find((item) => isSupportedArchiveName(item.file.name)) ?? files[0];
    if (pick) void loadArchiveFile(pick.file);
  });

  const clearArchive = () => {
    loadId.current += 1;
    setExtracted(null);
    setArchiveName('');
    setSelectedPath('');
    setChecked(new Set());
    setError('');
    setBusy(false);
    setLoadedBytes(0);
  };

  const entries = extracted?.entries ?? [];
  const selected = entries.find((entry) => entry.path === selectedPath) ?? null;

  const filteredEntries = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? entries.filter((entry) => entry.path.toLowerCase().includes(q)) : entries;
  }, [entries, filter]);

  const visibleEntries = filteredEntries.slice(0, limit);
  const allChecked = entries.length > 0 && checked.size === entries.length;
  const chosenEntries = entries.filter((entry) => checked.has(entry.path));

  const toggle = (path: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path); else next.add(path);
      return next;
    });
  };
  const toggleAll = () => {
    setChecked(allChecked ? new Set() : new Set(entries.map((entry) => entry.path)));
  };

  const downloadEntry = (entry: ArchiveEntry) => {
    const info = previewInfoFor(entry.path);
    downloadBlob(new Blob([entry.data as unknown as BlobPart], { type: info.mime || 'application/octet-stream' }), entry.name);
  };

  const downloadChosen = async () => {
    if (chosenEntries.length === 0 || busy) return;
    if (chosenEntries.length === 1) { downloadEntry(chosenEntries[0]); return; }
    setBusy(true);
    setError('');
    try {
      const created = await createArchive('zip', chosenEntries.map((entry) => ({ path: entry.path, data: entry.data })), 6);
      const base = archiveName.replace(/\.[^.]+$/, '') || 'archive';
      downloadBlob(new Blob([created.bytes as unknown as BlobPart], { type: 'application/zip' }), base + '-selected.zip');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const title = toolTitle(TOOL_MAP.get('zip-tool')!, locale);
  const statusText = error
    ? error
    : busy
      ? t('正在本地解压并读取文件…', 'Extracting archive locally…')
      : extracted
        ? `${archiveName} · ${extracted.format} · ${entries.length} ${t('个文件', 'files')} · ${formatBytes(extracted.totalSize)}`
        : t('把压缩包拖到窗口任意位置，或点击选择文件', 'Drop an archive anywhere in the window, or click to choose');

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={chosenEntries.length === 0 || busy} onClick={() => void downloadChosen()}>
          {busy ? c.running : t('下载选中', 'Download selected')}{chosenEntries.length ? ` (${chosenEntries.length})` : ''}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!selected} onClick={() => { if (selected) downloadEntry(selected); }}>
          <Icon name="download" size={14} />{t('下载当前文件', 'Download file')}
        </button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={error ? 'error' : extracted ? 'ok' : undefined} aria-hidden />
        {statusText}
      </WorkspaceStatus>
      <div className="ws-main">
        {dragging && (
          <div className="archive-drop-overlay" aria-hidden>
            <div className="archive-drop-card">
              <Icon name="upload" size={34} />
              <strong>{t('松开鼠标，打开压缩包', 'Drop to open the archive')}</strong>
              <span>{t('支持 ZIP、7Z、RAR、TAR、GZ、TAR.GZ、BZ2、XZ 等格式', 'Supports ZIP, 7Z, RAR, TAR, GZ, TAR.GZ, BZ2, XZ and more')}</span>
            </div>
          </div>
        )}
        <div className={'ws-panes' + (extracted ? '' : ' ws-panes--single')}>
          <WsPanel
            className={extracted ? '' : 'ws-panel--upload'}
            title={extracted ? archiveName : title}
            meta={extracted ? `${extracted.format} · ${entries.length} ${t('个文件', 'files')}` : undefined}
            tools={extracted ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={clearArchive}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (extracted ? '' : ' ws-drop-body--hero')}>
              {!extracted ? (
                <DropZone
                  accept={ACCEPT}
                  label={t('把压缩包拖到窗口任意位置，或点击选择', 'Drop an archive anywhere in the window, or click to choose')}
                  hint={t('支持 ZIP、7Z、RAR、TAR、GZ、TAR.GZ、BZ2、XZ、CAB、ISO、WIM 等；解压和预览都在浏览器本地完成', 'ZIP, 7Z, RAR, TAR, GZ, TAR.GZ, BZ2, XZ, CAB, ISO, WIM and more; extraction and preview stay in your browser')}
                  onFiles={(picked) => { if (picked[0]) void loadArchiveFile(picked[0]); }}
                />
              ) : (
                <>
                  <div className="tk-actions-row">
                    <button className="btn" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
                      <Icon name="folder" size={14} />{t('打开其他压缩包', 'Open another archive')}
                    </button>
                    <span className="hint" style={{ marginInlineStart: 'auto' }}>{t('也可以把新的压缩包拖到窗口任意位置', 'Or drop another archive anywhere in the window')}</span>
                  </div>
                  <div className="archive-list-bar">
                    <label className="archive-search">
                      <Icon name="search" size={15} />
                      <input value={filter} onChange={(e) => { setFilter(e.target.value); setLimit(150); }} placeholder={t('按文件名筛选…', 'Filter by file name…')} aria-label={t('按文件名筛选', 'Filter by file name')} />
                    </label>
                    <button className="btn" type="button" onClick={toggleAll}>{allChecked ? t('取消全选', 'Select none') : t('全选', 'Select all')}</button>
                    <span className="hint">{t('已选', 'Selected')} {checked.size} / {entries.length}</span>
                  </div>
                  {filteredEntries.length === 0 ? (
                    <p className="ws-aside-hint">{t('没有匹配的文件。', 'No matching files.')}</p>
                  ) : (
                    <div className="archive-entry-list" role="list">
                      {visibleEntries.map((entry) => {
                        const info = previewInfoFor(entry.path);
                        const active = entry.path === selectedPath;
                        return (
                          <div key={entry.path} className="archive-entry-row" data-active={active} role="listitem">
                            <input type="checkbox" checked={checked.has(entry.path)} onChange={() => toggle(entry.path)} aria-label={t('选择', 'Select') + ' ' + entry.path} />
                            <button type="button" className="archive-entry-main" onClick={() => setSelectedPath(entry.path)} title={entry.path}>
                              <span className="archive-entry-icon"><Icon name={kindIcon(info)} size={14} /></span>
                              <span className="archive-entry-path">{entry.path}</span>
                              <span className="archive-entry-size">{formatBytes(entry.size)}</span>
                            </button>
                          </div>
                        );
                      })}
                      {filteredEntries.length > visibleEntries.length && (
                        <button className="btn archive-show-more" type="button" onClick={() => setLimit((n) => n + 300)}>
                          {t(`显示更多（还有 ${filteredEntries.length - visibleEntries.length} 个）`, `Show more (${filteredEntries.length - visibleEntries.length} left)`)}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </WsPanel>

          {extracted && (
            <WsPanel
              title={selected ? selected.path : t('文件预览', 'File preview')}
              meta={selected ? `${formatBytes(selected.size)} · ${previewInfoFor(selected.path).kind}` : undefined}
              tools={selected ? (
                <button className="ws-icon-btn" type="button" title={t('下载当前文件', 'Download file')} aria-label={t('下载当前文件', 'Download file')} onClick={() => downloadEntry(selected)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {selected ? (
                <div className="archive-preview-pane">
                  <EntryPreview entry={selected} locale={locale} />
                </div>
              ) : (
                <WsEmpty icon="file-text" title={t('选择一个文件预览', 'Pick a file to preview')} body={t('压缩包里的图片、音视频、PDF、Markdown、代码与文本都可以直接在线预览。', 'Images, audio/video, PDF, Markdown, code and text inside the archive can be previewed online.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept={ACCEPT}
        aria-label={t('选择压缩包', 'Choose an archive')}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadArchiveFile(file);
          e.target.value = '';
        }}
      />

      <WsAside label={c.options}>
        {error && <div className="notice" data-tone="error">{error}</div>}
        {extracted ? (
          <>
            <WsSection title={t('压缩包信息', 'Archive info')}>
              <div className="archive-readout">
                <div><span>{t('文件名', 'File')}</span><b>{archiveName}</b></div>
                <div><span>{t('格式', 'Format')}</span><b>{extracted.format}</b></div>
                <div><span>{t('压缩包大小', 'Archive size')}</span><b>{formatBytes(loadedBytes)}</b></div>
                <div><span>{t('解压后大小', 'Extracted size')}</span><b>{formatBytes(extracted.totalSize)}</b></div>
                <div><span>{t('文件数', 'Files')}</span><b>{entries.length}</b></div>
                <div><span>{t('已选文件', 'Selected')}</span><b>{checked.size}</b></div>
              </div>
            </WsSection>
            <WsSection title={c.actions}>
              <button className="btn btn-primary ws-btn-full" type="button" disabled={chosenEntries.length === 0 || busy} onClick={() => void downloadChosen()}>
                <Icon name="download" size={14} />{busy ? c.running : `${t('下载选中', 'Download selected')} (${chosenEntries.length})`}
              </button>
              <button className="btn ws-btn-full" type="button" disabled={!selected} onClick={() => { if (selected) downloadEntry(selected); }}>
                <Icon name="download" size={14} />{t('下载当前文件', 'Download current file')}
              </button>
              <button className="btn ws-btn-full" type="button" disabled={busy} onClick={clearArchive}>
                <Icon name="trash" size={14} />{t('清空压缩包', 'Clear archive')}
              </button>
            </WsSection>
            <WsSection title={t('预览支持', 'Preview support')}>
              <p className="ws-aside-hint">{t('图片（PNG/JPG/GIF/WebP/BMP/SVG/ICO/AVIF）、音频、视频、PDF、Markdown、HTML、CSV、JSON、代码与文本直接预览；其他文件显示文件头十六进制视图。', 'Images (PNG/JPG/GIF/WebP/BMP/SVG/ICO/AVIF), audio, video, PDF, Markdown, HTML, CSV, JSON, code and text preview directly; other files show a hex view of the header.')}</p>
            </WsSection>
          </>
        ) : (
          <>
            <WsSection title={t('支持的格式', 'Supported formats')}>
              <p className="ws-aside-hint">{t('可解压 ZIP、7Z、RAR、TAR、GZ、TAR.GZ/TGZ、BZ2、XZ、CAB、ISO、WIM，以及文档型压缩包（DOCX / XLSX / PPTX / EPUB / APK / JAR 等）。', 'Extracts ZIP, 7Z, RAR, TAR, GZ, TAR.GZ/TGZ, BZ2, XZ, CAB, ISO, WIM and zip-based documents (DOCX / XLSX / PPTX / EPUB / APK / JAR).')}</p>
              <p className="ws-aside-hint">{t('解压、列举与预览全部在浏览器本地完成，文件不会上传。', 'Extraction, listing and preview all run locally in your browser; nothing is uploaded.')}</p>
            </WsSection>
            <WsSection title={t('怎么用', 'How to use')}>
              <p className="ws-aside-hint">{t('1. 把压缩包拖进窗口任意位置\n2. 左侧会列出压缩包内所有文件\n3. 点击文件即可预览，勾选后可批量下载（自动打包为 ZIP）', '1. Drop an archive anywhere in the window\n2. Every file inside is listed on the left\n3. Click a file to preview; tick files to download them together as a ZIP')}</p>
            </WsSection>
          </>
        )}
      </WsAside>
    </>
  );
}
