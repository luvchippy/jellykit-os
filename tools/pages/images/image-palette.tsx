'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-palette';

function isLight(hex: string): boolean {
  const h = hex.replace('#', '');
  if (h.length !== 6) return true;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

/** Palette from Image: dominant colours extracted from the photo as CSS-ready variables and swatches. */
export default function ImagePalettePage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [colors, setColors] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState('');
  const [copiedCss, setCopiedCss] = useState(false);
  const file = tool.files[0];
  const paletteFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!paletteFile) { setColors([]); return; }
    let alive = true;
    paletteFile.blob.text()
      .then((text) => {
        if (!alive) return;
        setColors(text.split(/\r?\n/).map((v) => v.trim()).filter((v) => /^#[0-9a-fA-F]{6}$/.test(v)));
      })
      .catch(() => { if (alive) setColors([]); });
    return () => { alive = false; };
  }, [paletteFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const css = colors.length
    ? ':root {\n' + colors.map((hex, idx) => `  --palette-${idx + 1}: ${hex.toLowerCase()};`).join('\n') + '\n}'
    : '';

  const copySwatch = async (hex: string) => {
    const ok = await copyText(hex.toUpperCase());
    if (ok) {
      setCopiedKey(hex);
      window.setTimeout(() => setCopiedKey((cur) => (cur === hex ? '' : cur)), 1200);
    }
  };
  const copyCss = async () => {
    if (!css) return;
    const ok = await copyText(css);
    if (ok) {
      setCopiedCss(true);
      window.setTimeout(() => setCopiedCss(false), 1400);
    }
  };
  const downloadCss = () => {
    if (!css || !file) return;
    downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), file.name.replace(/\.[^.]+$/, '') + '-palette.css');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : colors.length ? 'ok' : undefined}>
        {tool.error ? tool.error : colors.length
          ? `${colors.length} ${uiText(locale, '种主色', 'dominant colours')} · ${colors.join(' ')}`
          : tool.busy ? c.running : c.dropHint}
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
              title={uiText(locale, '配色方案', 'Palette')}
              meta={colors.length ? `${colors.length} ${uiText(locale, '色', 'colours')}` : tool.busy ? c.running : undefined}
              tools={css ? (
                <button className="ws-icon-btn" type="button" title={uiText(locale, '复制 CSS', 'Copy CSS')} aria-label={uiText(locale, '复制 CSS', 'Copy CSS')} onClick={() => void copyCss()}>
                  <Icon name={copiedCss ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {colors.length ? (
                <div className="ws-drop-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
                    {colors.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => void copySwatch(hex)}
                        title={uiText(locale, '点击复制色值', 'Click to copy')}
                        style={{
                          height: 74,
                          borderRadius: 10,
                          border: '1px solid var(--edge-strong)',
                          background: hex,
                          color: isLight(hex) ? '#14161f' : '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 2,
                          padding: '6px 4px',
                          cursor: 'pointer',
                          fontFamily: 'var(--font-mono)',
                          fontSize: 11.5,
                          fontWeight: 700,
                          boxShadow: 'var(--sh-sm)',
                        }}
                      >
                        <span>{copiedKey === hex ? uiText(locale, '已复制', 'Copied') : hex.toUpperCase()}</span>
                      </button>
                    ))}
                  </div>
                  <pre className="tk-pre" style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)' }}>{css}</pre>
                </div>
              ) : (
                <WsEmpty icon="palette" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '提取说明', 'Extraction')}>
          <p className="ws-aside-hint">
            {uiText(locale, '把图片按 RGB 每通道高 4 位分桶统计，取出现频率最高的前 8 个颜色并求桶内平均，作为网页主色参考。', 'The image is bucketed by the top 4 bits of each RGB channel; the 8 most frequent colours are averaged within each bucket and returned as web palette candidates.')}
          </p>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>
            {uiText(locale, '点击色块可复制十六进制色值，右侧代码块可直接用于 CSS 自定义属性。', 'Click a swatch to copy its hex value; the code block at the bottom is ready to paste into CSS custom properties.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!css} onClick={() => void copyCss()}>
            <Icon name={copiedCss ? 'check' : 'copy'} size={14} />{copiedCss ? c.copied : uiText(locale, '复制 CSS', 'Copy CSS')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!css} onClick={downloadCss}>
            <Icon name="download" size={14} />{uiText(locale, '下载 CSS', 'Download CSS')}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
