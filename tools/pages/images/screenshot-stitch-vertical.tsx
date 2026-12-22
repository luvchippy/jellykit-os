'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Combined { blob: Blob; width: number; height: number; }

function Thumb({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? <img src={url} alt="" style={{ width: 38, height: 38, flex: 'none', objectFit: 'cover', borderRadius: 8, border: '1px solid var(--edge)' }} /> : <span className="ws-file-index"><Icon name="image" size={14} /></span>;
}

async function combineFiles(files: File[], direction: 'horizontal' | 'vertical', gap: number): Promise<Combined> {
  const bitmaps: ImageBitmap[] = [];
  for (const f of files) bitmaps.push(await createImageBitmap(f));
  const g = Math.max(0, Math.round(gap));
  const totalW = direction === 'horizontal'
    ? bitmaps.reduce((sum, b) => sum + b.width, 0) + g * Math.max(0, bitmaps.length - 1)
    : Math.max(1, ...bitmaps.map((b) => b.width));
  const totalH = direction === 'vertical'
    ? bitmaps.reduce((sum, b) => sum + b.height, 0) + g * Math.max(0, bitmaps.length - 1)
    : Math.max(1, ...bitmaps.map((b) => b.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, totalW);
  canvas.height = Math.max(1, totalH);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  let offset = 0;
  for (const bmp of bitmaps) {
    ctx.drawImage(bmp, direction === 'horizontal' ? offset : 0, direction === 'horizontal' ? 0 : offset);
    offset += (direction === 'horizontal' ? bmp.width : bmp.height) + g;
    bmp.close();
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
  return { blob, width: canvas.width, height: canvas.height };
}

/** Stitch Screenshots (Vertical): stack several screenshots into one long canvas image, reorder them in the list. */
export default function ScreenshotStitchVerticalPage({ locale }: PageProps) {
  const tool = useTool('screenshot-stitch-vertical');
  const c = wsCopy(locale);
  const [out, setOut] = useState<Combined | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const files = tool.files;
  const hasFiles = files.length > 0;
  const gap = Number(tool.opts.gap ?? 0);

  useEffect(() => {
    if (!tool.spec || files.length === 0) { setOut(null); setBusy(false); setErr(''); return; }
    let alive = true;
    setBusy(true);
    setErr('');
    const timer = window.setTimeout(() => {
      void combineFiles(files, 'vertical', gap)
        .then((next) => { if (alive) setOut(next); })
        .catch((e) => { if (alive) { setOut(null); setErr(e instanceof Error ? e.message : String(e)); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 160);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [files, gap, tool.spec]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('screenshot-stitch-vertical')!, locale);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= files.length) return;
    const next = files.slice();
    [next[i], next[j]] = [next[j], next[i]];
    tool.setFiles(next);
  };
  const removeAt = (i: number) => tool.setFiles(files.filter((_, idx) => idx !== i));
  const download = () => { if (out) downloadBlob(out.blob, 'combined.png'); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? (files.length > 1 ? 'ok' : 'warn') : undefined}>
        {err ? err : !hasFiles ? c.dropHint : out ? `${files.length} ${uiText(locale, '张图片', 'images')} · ${out.width}×${out.height} · combined.png · ${formatBytes(out.blob.size)}` : busy ? c.running : uiText(locale, '至少需要 2 张截图', 'Add at least 2 screenshots')}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '图片列表（从上到下）', 'Images (top to bottom)')}
            meta={hasFiles ? `${files.length}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加截图', 'Add more screenshots') : uiText(locale, '拖入多张截图，或点击选择', 'Drop screenshots, or click to choose')}
                hint={uiText(locale, '可多选，按列表顺序从上到下拼成长图', 'Multi-select; stacked top to bottom in list order')}
                onFiles={(picked) => { if (hasFiles) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
              {hasFiles ? (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={`${f.name}-${i}-${f.size}`}>
                      <span className="ws-file-name"><Thumb file={f} /><span className="ws-file-index">{i + 1}</span>{f.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" aria-label="↑" title="↑" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                        <button className="ws-mini-btn" type="button" aria-label="↓" title="↓" disabled={i === files.length - 1} onClick={() => move(i, 1)}>↓</button>
                        <button className="ws-mini-btn" type="button" aria-label={c.remove} title={c.remove} onClick={() => removeAt(i)}><Icon name="close" size={12} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={title}
              meta={out ? `${out.width}×${out.height} · ${formatBytes(out.blob.size)}` : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt="combined.png" /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={files.length < 2 ? uiText(locale, '至少添加 2 张图片才能拼接', 'Add at least 2 images to stitch') : c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '拼接设置', 'Stitch settings')}>
          <div className="tk-result-tile" style={{ marginBottom: 12 }}>
            <span>{specText(locale, 'Direction')}</span>
            <strong>{uiText(locale, '从上到下', 'Top to bottom')}</strong>
            <small>{uiText(locale, '用 ↑ ↓ 调整每张截图的顺序', 'Use ↑ ↓ to reorder each screenshot')}</small>
          </div>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="gap" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '每张截图左对齐，宽度取最宽的一张，空隙用白色填充。', 'Each screenshot is left-aligned; width follows the widest, gaps fill with white.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!hasFiles} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
