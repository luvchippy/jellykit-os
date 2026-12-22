'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { copyText, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const swatchGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 10 };
const swatch: CSSProperties = { padding: 0, border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)', cursor: 'pointer', textAlign: 'left' };
const swatchMeta: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 9px', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--ink-2)' };

/** Color Extractor: read the palette file the engine produces and render clickable swatches. */
export default function ColorExtractorPage({ locale }: PageProps) {
  const tool = useTool('color-extractor');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [colors, setColors] = useState<string[]>([]);
  const [copiedHex, setCopiedHex] = useState('');
  const file = tool.files[0];
  const paletteFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const blob = paletteFile?.blob;
    if (!blob) { setColors([]); return; }
    let alive = true;
    blob.text().then((text) => {
      if (!alive) return;
      setColors(text.split(/\r?\n/).map((line) => line.trim()).filter((line) => /^#[0-9a-f]{6}$/i.test(line)));
    }).catch(() => { if (alive) setColors([]); });
    return () => { alive = false; };
  }, [paletteFile]);

  const copyHex = async (hex: string) => {
    const ok = await copyText(hex);
    if (!ok) return;
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex((cur) => (cur === hex ? '' : cur)), 1400);
  };

  if (!tool.spec) return <ToolLoading />;

  return (
    <>
      <ToolActions tool={tool} locale={locale} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : colors.length ? 'ok' : undefined}>
        {tool.error ? tool.error : colors.length ? colors.length + ' ' + uiText(locale, '种颜色', 'colours') + ' · ' + uiText(locale, '点击色块复制', 'click a swatch to copy') : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={file ? uiText(locale, '更换图片', 'Replace image') : uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')}
                hint={uiText(locale, '文件不会离开这台设备', 'Files stay on this device')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={uiText(locale, '调色板', 'Palette')}
              meta={colors.length ? colors.length + ' ' + uiText(locale, '种颜色', 'colours') : tool.busy ? c.running : undefined}
              tools={paletteFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {colors.length ? (
                <div className="ws-drop-body">
                  <div style={swatchGrid}>
                    {colors.map((hex) => (
                      <button key={hex} type="button" style={swatch} title={hex} aria-label={hex} onClick={() => void copyHex(hex)}>
                        <span style={{ display: 'block', height: 68, background: hex }} />
                        <span style={swatchMeta}>
                          {hex.toUpperCase()}
                          <Icon name={copiedHex === hex ? 'check' : 'copy'} size={12} />
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="ws-aside-hint">{uiText(locale, '颜色按像素占比从高到低排列；点击色块即可复制十六进制色值。', 'Colours are ordered by pixel share; click a swatch to copy its hex value.')}</p>
                </div>
              ) : (
                <WsEmpty icon="palette" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '调色板', 'Palette')}>
          <p className="ws-aside-hint">{uiText(locale, '提取画面中占比最高的 8 种颜色，忽略透明区域。', 'Pulls the 8 most common colours in the image; transparent areas are ignored.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!paletteFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载色值列表', 'Download palette')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '调色板文件为纯文本，每行一个 #RRGGBB 色值。', 'The palette file is plain text with one #RRGGBB value per line.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
