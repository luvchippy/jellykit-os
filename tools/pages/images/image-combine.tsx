'use client';

import { useEffect, useRef, useState } from 'react';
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

const ID = 'image-combine';
const MAX_PIXELS = 12_000_000;
const MAX_SIDE = 8192;

/** Image Combiner: stitch several images side by side or stacked, in list order, with a gap. */
export default function ImageCombinePage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [out, setOut] = useState<{ blob: Blob; url: string; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);
  const files = tool.files;
  const direction = String(tool.opts.direction ?? 'horizontal');
  const gap = Math.max(0, Math.min(80, Number(tool.opts.gap ?? 12)));

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  useEffect(() => {
    if (!files.length) {
      setBusy(false);
      setError('');
      setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
      urlsRef.current = [];
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      const bitmaps: ImageBitmap[] = [];
      try {
        for (const f of files) bitmaps.push(await createImageBitmap(f));
        if (!alive) return;
        const sum = bitmaps.reduce((s, b) => s + b.width * b.height, 0);
        let factor = Math.min(1, Math.sqrt(MAX_PIXELS / Math.max(1, sum)));
        const rawW = direction === 'vertical' ? Math.max(...bitmaps.map((b) => b.width)) : bitmaps.reduce((s, b) => s + b.width, 0) + gap * (bitmaps.length - 1);
        const rawH = direction === 'vertical' ? bitmaps.reduce((s, b) => s + b.height, 0) + gap * (bitmaps.length - 1) : Math.max(...bitmaps.map((b) => b.height));
        factor = Math.min(factor, MAX_SIDE / Math.max(1, rawW, rawH));
        const dims = bitmaps.map((b) => ({ w: Math.max(1, Math.round(b.width * factor)), h: Math.max(1, Math.round(b.height * factor)) }));
        const gapPx = Math.max(0, Math.round(gap * factor));
        const totalW = direction === 'vertical' ? Math.max(...dims.map((d) => d.w)) : dims.reduce((s, d) => s + d.w, 0) + gapPx * (dims.length - 1);
        const totalH = direction === 'vertical' ? dims.reduce((s, d) => s + d.h, 0) + gapPx * (dims.length - 1) : Math.max(...dims.map((d) => d.h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, totalW);
        canvas.height = Math.max(1, totalH);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingQuality = 'high';
        let offset = 0;
        for (let i = 0; i < bitmaps.length; i++) {
          const d = dims[i];
          ctx.drawImage(bitmaps[i], direction === 'vertical' ? 0 : offset, direction === 'vertical' ? offset : 0, d.w, d.h);
          offset += (direction === 'vertical' ? d.h : d.w) + gapPx;
        }
        const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), 'image/png'));
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url, w: canvas.width, h: canvas.height }; });
        urlsRef.current = [url];
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
        urlsRef.current = [];
      } finally {
        bitmaps.forEach((b) => b.close());
        if (alive) setBusy(false);
      }
    }, 160);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [files, direction, gap]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFiles = files.length > 0;
  const customResult = out ? { files: [{ name: 'combined.png', blob: out.blob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(out), downloadResult: () => { if (out) downloadBlob(out.blob, 'combined.png'); } };

  const move = (idx: number, delta: -1 | 1) => {
    const j = idx + delta;
    if (j < 0 || j >= files.length) return;
    const next = [...files];
    [next[idx], next[j]] = [next[j], next[idx]];
    tool.setFiles(next);
  };
  const remove = (idx: number) => tool.setFiles(files.filter((_, i) => i !== idx));

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `combined.png · ${out.w}×${out.h} px · ${files.length} ${uiText(locale, '张图片', 'images')} · ${formatBytes(out.blob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '图片列表', 'Image list')}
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
                label={hasFiles ? uiText(locale, '继续添加图片', 'Add more images') : c.dropLabel}
                hint={hasFiles ? uiText(locale, '新图片会追加到列表末尾', 'New images are appended to the end') : uiText(locale, '可一次选择多张，按列表顺序拼接', 'Pick several at once; they combine in list order')}
                onFiles={(picked) => { if (!picked.length) return; if (tool.files.length) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
              {hasFiles && (
                <div className="ws-filelist">
                  {files.map((f, idx) => (
                    <div className="ws-file-row" key={f.name + ':' + f.size + ':' + idx}>
                      <span className="ws-file-name"><Icon name="image" size={14} />{idx + 1}. {f.name}</span>
                      <span className="hint" style={{ marginInlineStart: 'auto' }}>{formatBytes(f.size)}</span>
                      <button className="ws-mini-btn" type="button" title={uiText(locale, '上移', 'Move up')} aria-label={uiText(locale, '上移', 'Move up')} disabled={idx === 0} onClick={() => move(idx, -1)}>↑</button>
                      <button className="ws-mini-btn" type="button" title={uiText(locale, '下移', 'Move down')} aria-label={uiText(locale, '下移', 'Move down')} disabled={idx === files.length - 1} onClick={() => move(idx, 1)}>↓</button>
                      <button className="ws-mini-btn" type="button" title={c.remove} aria-label={c.remove} onClick={() => remove(idx)}>
                        <Icon name="close" size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={c.result}
              meta={out ? `${out.w}×${out.h}` : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, 'combined.png')}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {out?.url ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={out.url} alt="combined.png" /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '拼接设置', 'Stitching')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="direction" />
            <FieldControl tool={tool} locale={locale} name="gap" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '按列表顺序横向并排或纵向堆叠，间隙用白色填充；超出 1200 万像素或 8192px 时会等比缩小。', 'Places images in list order side by side or stacked, filling gaps with white; output is scaled down when it exceeds 12 megapixels or 8192px.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, 'combined.png'); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
