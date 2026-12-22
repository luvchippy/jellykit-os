'use client';

import { useEffect, useRef, useState } from 'react';
import { zipSync } from 'fflate';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Item { name: string; blob: Blob; url: string; src: number }

/** jpg-to-png: batch-converts every dropped file through the spec engine, one file at a time. */
export default function JpgToPngPage({ locale }: PageProps) {
  const tool = useTool('jpg-to-png', { auto: false });
  const c = wsCopy(locale);
  const [srcUrls, setSrcUrls] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = tool.files.map((f) => URL.createObjectURL(f));
    setSrcUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [tool.files]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); urlsRef.current = []; }, []);

  useEffect(() => {
    const spec = tool.spec;
    const files = tool.files;
    const opts = tool.opts;
    if (!spec || !files.length) {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
      setItems([]); setBusy(false); setError('');
      return;
    }
    let alive = true;
    setBusy(true); setError('');
    const timer = window.setTimeout(async () => {
      try {
        const next: Item[] = [];
        for (const f of files) {
          const res = await spec.run({ text: '', files: [f], opts });
          const out = res.files?.[0];
          if (!out) throw new Error(res.note || res.text || 'conversion failed');
          next.push({ name: out.name, blob: out.blob, url: URL.createObjectURL(out.blob), src: f.size });
        }
        if (!alive) { next.forEach((it) => URL.revokeObjectURL(it.url)); return; }
        urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        urlsRef.current = next.map((it) => it.url);
        setItems(next);
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : String(e));
          urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
          urlsRef.current = [];
          setItems([]);
        }
      } finally {
        if (alive) setBusy(false);
      }
    }, 220);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tool.spec, tool.files, tool.opts]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('jpg-to-png')!, locale);
  const hasFiles = tool.files.length > 0;
  const accept = tool.spec.accept ?? 'image/*';
  const totalSrc = items.reduce((sum, it) => sum + it.src, 0);
  const totalOut = items.reduce((sum, it) => sum + it.blob.size, 0);

  const downloadAll = async () => {
    if (!items.length) return;
    const entries: Record<string, Uint8Array> = {};
    for (const it of items) {
      let name = it.name;
      let n = 1;
      while (entries[name]) { n += 1; name = it.name.replace(/(\.[^.]+)$/, `-${n}$1`); }
      entries[name] = new Uint8Array(await it.blob.arrayBuffer());
    }
    const zipped = zipSync(entries);
    const buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer;
    downloadBlob(new Blob([buffer], { type: 'application/zip' }), 'jpg-to-png-images.zip');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!items.length} onClick={() => void downloadAll()}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : undefined}>
        {error ? error : busy ? c.running : items.length ? `${items.length}/${tool.files.length} ${uiText(locale, '张已转换', 'converted')} · ${formatBytes(totalSrc)} → ${formatBytes(totalOut)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'JPG 原图', 'JPG originals')}
            meta={hasFiles ? `${tool.files.length} ${uiText(locale, '张', 'files')}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              {!hasFiles && <DropZone accept={accept} multiple label={uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')} hint={uiText(locale, '支持多选，逐张转换', 'Multi-select — converted one by one')} onFiles={(picked) => tool.addFiles(picked)} />}
              {hasFiles && (
                <>
                  <div className="ws-filelist">
                    {tool.files.map((f, i) => (
                      <div className="ws-file-row" key={f.name + i}>
                        <span className="ws-file-name">
                          {srcUrls[i] ? <img src={srcUrls[i]} alt={f.name} style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, flex: 'none' }} /> : <Icon name="image" size={14} />}
                          {f.name}
                        </span>
                        <span className="hint">{formatBytes(f.size)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} multiple label={uiText(locale, '继续添加图片', 'Add more images')} hint={c.dropHint} onFiles={(picked) => tool.addFiles(picked)} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, 'PNG 结果', 'PNG output')}
              meta={items.length ? `${items.length} ${uiText(locale, '张', 'files')}` : busy ? c.running : undefined}
              tools={items.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={() => void downloadAll()}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {items.length === 1 ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={items[0].url} alt={items[0].name} /></div>
                  <span className="hint">{items[0].name} · {formatBytes(items[0].src)} → {formatBytes(items[0].blob.size)}</span>
                </div>
              ) : items.length > 1 ? (
                <div className="ws-drop-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
                    {items.map((it) => (
                      <div className="tk-result-tile" key={it.name}>
                        <div className="tk-checker" style={{ borderRadius: 8, padding: 4, display: 'grid', placeItems: 'center', minHeight: 84 }}>
                          <img src={it.url} alt={it.name} style={{ maxWidth: '100%', maxHeight: 110, display: 'block', borderRadius: 4 }} />
                        </div>
                        <span style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{it.name}</span>
                        <small>{formatBytes(it.src)} → {formatBytes(it.blob.size)}</small>
                        <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(it.blob, it.name)}>
                          <Icon name="download" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '转换后的图片会显示在这里。', 'Converted images appear here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Format')}>
          <p className="ws-aside-hint">{uiText(locale, '输出为无损 PNG，透明区域会被保留。', 'Output is lossless PNG, and transparency is preserved.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={() => void downloadAll()}>
            <Icon name="download" size={14} />{uiText(locale, '下载全部（ZIP）', 'Download all (ZIP)')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '引擎每次只处理第一张文件；页面循环调用同一转换引擎，批量处理全部图片并打包下载。', 'The engine only handles the first file per run; the page loops over every image through the same engine and packs a ZIP.')}</p>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '无损 PNG 通常比 JPG 大，适合需要透明背景或再次编辑的场景。', 'Lossless PNG is usually larger than JPG — best for transparency or further editing.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
