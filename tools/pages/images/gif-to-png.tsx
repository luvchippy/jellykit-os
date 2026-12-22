'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'gif-to-png';

interface Converted {
  id: string;
  src: File;
  pngName: string;
  blob: Blob;
  url: string;
  w: number;
  h: number;
}

async function gifToPng(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const bitmap = await createImageBitmap(file);
  const w = bitmap.width;
  const h = bitmap.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
  return { blob, w, h };
}

/** GIF to PNG: multi-file batch conversion of GIFs to PNG in the browser. */
export default function GifToPngPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [items, setItems] = useState<Converted[]>([]);
  const [selected, setSelected] = useState(0);
  const [srcUrl, setSrcUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const files = tool.files;
  const current = items.length ? items[Math.min(selected, items.length - 1)] : null;

  useEffect(() => {
    if (!current) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(current.src);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [current]);

  useEffect(() => {
    if (!files.length) {
      setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return []; });
      setBusy(false);
      setError('');
      setSelected(0);
      return;
    }
    let alive = true;
    const made: string[] = [];
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const next: Converted[] = [];
        for (let idx = 0; idx < files.length; idx++) {
          const f = files[idx];
          const { blob, w, h } = await gifToPng(f);
          if (!alive) { made.forEach((u) => URL.revokeObjectURL(u)); return; }
          const url = URL.createObjectURL(blob);
          made.push(url);
          next.push({ id: f.name + ':' + f.size + ':' + idx, src: f, pngName: f.name.replace(/\.[^.]+$/, '') + '.png', blob, url, w, h });
        }
        if (!alive) { made.forEach((u) => URL.revokeObjectURL(u)); return; }
        setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return next; });
        setSelected(0);
      } catch (e) {
        if (!alive) return;
        made.forEach((u) => URL.revokeObjectURL(u));
        setError(e instanceof Error ? e.message : String(e));
        setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return []; });
      } finally {
        if (alive) setBusy(false);
      }
    }, 150);
    return () => { alive = false; window.clearTimeout(timer); made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [files]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFiles = files.length > 0;
  const totalIn = files.reduce((s, f) => s + f.size, 0);
  const totalOut = items.reduce((s, it) => s + it.blob.size, 0);
  const customResult = items.length ? { files: items.map((it) => ({ name: it.pngName, blob: it.blob })) } : null;
  const downloadAll = () => items.forEach((it) => downloadBlob(it.blob, it.pngName));
  const actionsTool = { ...tool, result: customResult, hasResult: items.length > 0, downloadResult: downloadAll };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : undefined}>
        {error ? error : items.length ? `${items.length} PNG · ${formatBytes(totalIn)} → ${formatBytes(totalOut)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'GIF 原图', 'GIF source')}
            meta={hasFiles ? `${files.length} ${uiText(locale, '个文件', 'files')} · ${formatBytes(totalIn)}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/gif'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加 GIF', 'Add more GIFs') : c.dropLabel}
                hint={uiText(locale, '可一次选择多个 GIF 文件', 'Select several GIF files at once')}
                onFiles={(picked) => { if (!picked.length) return; if (tool.files.length) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={current?.src.name ?? ''} /></div> : null}
              {hasFiles && (
                <div className="ws-filelist">
                  {items.map((it, idx) => (
                    <button
                      key={it.id}
                      type="button"
                      className="ws-file-row"
                      onClick={() => setSelected(idx)}
                      style={{ width: '100%', textAlign: 'left', cursor: 'pointer', borderColor: idx === selected ? 'var(--accent)' : undefined }}
                    >
                      <span className="ws-file-name"><Icon name="image" size={14} />{idx + 1}. {it.src.name}</span>
                      <span className="hint">{formatBytes(it.src.size)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, 'PNG 结果', 'PNG output')}
              meta={current ? `${current.w}×${current.h} · ${formatBytes(current.blob.size)}` : busy ? c.running : undefined}
              tools={items.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {current ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={current.url} alt={current.pngName} /></div>
                  <div className="ws-filelist">
                    {items.map((it, idx) => (
                      <div className="ws-file-row" key={it.id} style={{ outline: idx === selected ? '1px solid var(--accent)' : undefined }}>
                        <span className="ws-file-name"><Icon name="image" size={14} />{it.pngName}</span>
                        <span className="hint">{formatBytes(it.blob.size)}</span>
                        <button className="ws-mini-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(it.blob, it.pngName)}>
                          <Icon name="download" size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '批量转换', 'Batch conversion')}>
          <p className="ws-aside-hint">
            {uiText(locale, '逐个文件用浏览器解码后重新编码为无损 PNG，文件名保持原名并改为 .png。', 'Each file is decoded by the browser and re-encoded as lossless PNG, keeping the original name with a .png extension.')}
          </p>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>
            {uiText(locale, '注意：动图 GIF 只会转换第一帧，浏览器 canvas 无法导出多帧 PNG。', 'Note: animated GIFs convert their first frame only — browser canvas cannot export multi-frame PNGs.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
          {current && (
            <button className="btn ws-btn-full" type="button" onClick={() => downloadBlob(current.blob, current.pngName)}>
              {uiText(locale, '只下载选中的 PNG', 'Download selected PNG')}
            </button>
          )}
        </WsSection>
      </WsAside>
    </>
  );
}
