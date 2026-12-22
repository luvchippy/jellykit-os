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

const ID = 'green-screen-remover';
const PRESETS: { key: string; zh: string; en: string; color: string }[] = [
  { key: 'green', zh: '绿幕', en: 'Green', color: '#00b140' },
  { key: 'blue', zh: '蓝幕', en: 'Blue', color: '#0047ab' },
  { key: 'white', zh: '白底', en: 'White', color: '#ffffff' },
];

/** Green Screen Remover: chroma-key the chosen colour out and preview on a checkerboard. */
export default function GreenScreenRemoverPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const keyColor = String(tool.opts.color ?? '#00b140');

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

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)} · ${keyColor.toUpperCase()}` : c.dropHint}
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
              meta={outFile ? uiText(locale, '透明 PNG', 'Transparent PNG') : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? title} /></div></div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '抠像', 'Chroma key')}>
          <div className="ws-seg ws-seg--wrap" role="radiogroup" aria-label={uiText(locale, '常见背景色', 'Common key colours')}>
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                role="radio"
                aria-checked={keyColor.toLowerCase() === p.color}
                className="ws-seg-btn"
                data-on={keyColor.toLowerCase() === p.color}
                onClick={() => tool.setOpt('color', p.color)}
              >
                <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 99, background: p.color, border: '1px solid var(--edge-strong)', marginRight: 5, verticalAlign: '-1px' }} />
                {uiText(locale, p.zh, p.en)}
              </button>
            ))}
          </div>
          <div className="ws-fields" style={{ marginTop: 12 }}>
            <FieldControl tool={tool} locale={locale} name="color" />
            <FieldControl tool={tool} locale={locale} name="tolerance" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '颜色距离小于容差的像素会变为透明；容差越大抠得越干净，也越容易误伤主体。', 'Pixels within the tolerance of the key colour become transparent. A higher tolerance removes more background but may eat into the subject.')}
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
