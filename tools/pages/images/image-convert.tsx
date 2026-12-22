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

const ID = 'image-convert';
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif' };

/** Image Converter: PNG / JPEG / WebP / AVIF conversion with a before/after size readout. */
export default function ImageConvertPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const format = String(tool.opts.format ?? 'png');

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
  const saved = file && outFile ? Math.round((1 - outFile.blob.size / file.size) * 100) : 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : fallback ? 'warn' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile
          ? fallback
            ? uiText(locale, '当前浏览器无法编码所选格式，已回退为：', 'This browser cannot encode the selected format; output fell back to: ') + (outFile.blob.type || 'PNG')
            : `${outFile.name} · ${formatBytes(file ? file.size : 0)} → ${formatBytes(outFile.blob.size)}${saved !== 0 ? ` · ${saved > 0 ? '-' : '+'}${Math.abs(saved)}%` : ''}`
          : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? `${(file!.type || uiText(locale, '未知', 'unknown')).replace('image/', '').toUpperCase()} · ${formatBytes(file!.size)}` : undefined}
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
              meta={outFile ? `${format.toUpperCase()} · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? title} /></div>
                  <div className="ws-filelist">
                    <div className="ws-file-row">
                      <span className="ws-file-name"><Icon name="image" size={14} />{outFile?.name}</span>
                      <span className="hint">{file ? `${formatBytes(file.size)} → ${formatBytes(outFile!.blob.size)}` : ''}</span>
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
        <WsSection title={uiText(locale, '输出格式', 'Output format')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="format" />
            <FieldControl tool={tool} locale={locale} name="quality" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {format === 'png'
              ? uiText(locale, 'PNG 为无损格式，质量滑块不生效。', 'PNG is lossless, so the quality slider has no effect.')
              : uiText(locale, '质量仅对非 PNG 格式生效；AVIF 需要较新的浏览器支持。', 'Quality applies to non-PNG formats only; AVIF needs a recent browser.')}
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
