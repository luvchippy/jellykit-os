'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** SVG to PNG: drop or paste SVG, preview the source, rasterise to PNG with a chosen width. */
export default function SvgToPngPage({ locale }: PageProps) {
  const tool = useTool('svg-to-png');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [pasted, setPasted] = useState('');

  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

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

  const title = toolTitle(TOOL_MAP.get('svg-to-png')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/svg+xml,.svg';
  const usePasted = () => {
    const text = pasted.trim();
    if (!text) return;
    tool.setFiles([new File([text], 'pasted.svg', { type: 'image/svg+xml' })]);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'SVG 源文件', 'SVG source')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && (
                <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              )}
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? title} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title="PNG"
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? title} /></div></div>
              ) : (
                <WsEmpty icon="image" title={tool.error ? tool.error : tool.busy ? c.running : c.emptyResultTitle} body={tool.error ? undefined : c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Size')}>
          <FieldControl tool={tool} locale={locale} name="size" />
          <p className="ws-aside-hint">{uiText(locale, '输出宽度（px），高度按 SVG 比例自动计算。', 'Output width in pixels; the height follows the SVG ratio.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '粘贴 SVG', 'Paste SVG')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, 'SVG 代码', 'SVG code')}</span>
            <textarea className="ws-input ws-input-area" rows={4} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="<svg …></svg>" spellCheck={false} />
          </label>
          <button className="btn ws-btn-full" type="button" disabled={!pasted.trim()} onClick={usePasted}>
            <Icon name="check" size={14} />{uiText(locale, '渲染粘贴的 SVG', 'Render pasted SVG')}
          </button>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
