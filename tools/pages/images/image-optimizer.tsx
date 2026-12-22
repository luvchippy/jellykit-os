'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-optimizer';
const MIME: Record<string, string> = { webp: 'image/webp', avif: 'image/avif' };

/** Image Optimizer: one-click web-ready WebP/AVIF with size-savings tiles. */
export default function ImageOptimizerPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const format = String(tool.opts.format ?? 'webp');
  const quality = Number(tool.opts.quality ?? 70);

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const fallback = Boolean(outFile && MIME[format] && outFile.blob.type !== MIME[format]);
  const savedPct = file && outFile ? Math.round((1 - outFile.blob.size / file.size) * 100) : 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : fallback ? 'warn' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile
          ? fallback
            ? uiText(locale, '当前浏览器无法编码所选格式，已回退为：', 'This browser cannot encode the selected format; output fell back to: ') + (outFile.blob.type || 'PNG')
            : `${outFile.name} · ${formatBytes(file ? file.size : 0)} → ${formatBytes(outFile.blob.size)}${savedPct > 0 ? ` · ${savedPct}% ${uiText(locale, '更小', 'smaller')}` : ''}`
          : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={outFile ? `${format.toUpperCase()} · ${quality}%` : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? title} /></div>
                  <div className="tk-result-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                    <div className="tk-result-tile">
                      <span>{uiText(locale, '原始大小', 'Original')}</span>
                      <strong style={{ fontSize: 16 }}>{file ? formatBytes(file.size) : '—'}</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>{uiText(locale, '优化后', 'Optimized')}</span>
                      <strong style={{ fontSize: 16 }}>{outFile ? formatBytes(outFile.blob.size) : '—'}</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>{uiText(locale, '节省', 'Saved')}</span>
                      <strong style={{ fontSize: 16 }}>{savedPct > 0 ? `${savedPct}%` : '0%'}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '网页优化', 'Web optimisation')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="format" />
            <FieldControl tool={tool} locale={locale} name="quality" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '浏览器端用 canvas 重新编码，同时丢弃 EXIF、GPS 等隐藏元数据。质量越低体积越小，AVIF 通常比 WebP 更小但更慢。', 'Re-encoded in the browser with canvas, which also drops hidden EXIF/GPS metadata. Lower quality means smaller output; AVIF is usually smaller than WebP but slower to encode.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
