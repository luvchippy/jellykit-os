'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-dimensions';

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

interface DimInfo {
  w: number;
  h: number;
  mp: string;
  ratio: string;
  decimal: string;
  orientation: 'landscape' | 'portrait' | 'square';
  total: string;
}

/** Image Dimensions: width, height, aspect ratio and megapixels read straight from the decoded image. */
export default function ImageDimensionsPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [info, setInfo] = useState<DimInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) {
      setInfo(null);
      setError('');
      setBusy(false);
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    createImageBitmap(file)
      .then((bitmap) => {
        if (!alive) { bitmap.close(); return; }
        const w = bitmap.width;
        const h = bitmap.height;
        bitmap.close();
        const g = gcd(w, h);
        setInfo({
          w,
          h,
          mp: (w * h / 1e6).toFixed(2),
          ratio: `${w / g}:${h / g}`,
          decimal: (w / h).toFixed(3),
          orientation: w === h ? 'square' : w > h ? 'landscape' : 'portrait',
          total: new Intl.NumberFormat(locale).format(w * h),
        });
        setBusy(false);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setInfo(null);
        setBusy(false);
      });
    return () => { alive = false; };
  }, [file, locale]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const infoText = info && file
    ? [
        `file: ${file.name}`,
        `type: ${file.type || 'unknown'}`,
        `size: ${file.size} bytes`,
        `dimensions: ${info.w} × ${info.h}`,
        `megapixels: ${info.mp}`,
        `aspect: ${info.ratio} (${info.decimal})`,
        `pixels: ${info.w * info.h}`,
      ].join('\n')
    : '';
  const customResult = infoText ? { text: infoText } : null;
  const actionsTool = {
    ...tool,
    result: customResult,
    hasResult: Boolean(infoText),
    copied,
    copyResult: async () => {
      if (!infoText) return false;
      const ok = await copyText(infoText);
      if (ok) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      }
      return ok;
    },
    downloadResult: () => {
      if (!infoText || !file) return;
      downloadBlob(new Blob([infoText], { type: 'text/plain;charset=utf-8' }), file.name.replace(/\.[^.]+$/, '') + '-info.txt');
    },
  };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} />
      <ToolStatus tone={error ? 'error' : info ? 'ok' : undefined}>
        {error ? error : info ? `${info.w} × ${info.h} px · ${info.mp} MP · ${info.ratio}` : c.dropHint}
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
              title={uiText(locale, '尺寸信息', 'Dimensions')}
              meta={busy ? c.running : info ? `${info.orientation === 'landscape' ? uiText(locale, '横向', 'Landscape') : info.orientation === 'portrait' ? uiText(locale, '纵向', 'Portrait') : uiText(locale, '正方形', 'Square')}` : undefined}
            >
              {info ? (
                <div className="ws-drop-body">
                  <div className="tk-result-grid">
                    <div className="tk-result-tile">
                      <span>{specText(locale, 'Width')}</span>
                      <strong>{info.w} px</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>{specText(locale, 'Height')}</span>
                      <strong>{info.h} px</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>{uiText(locale, '宽高比', 'Aspect ratio')}</span>
                      <strong>{info.ratio}</strong>
                      <small>{info.decimal}</small>
                    </div>
                    <div className="tk-result-tile">
                      <span>{uiText(locale, '像素数', 'Megapixels')}</span>
                      <strong>{info.mp} MP</strong>
                      <small>{info.total} px</small>
                    </div>
                  </div>
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)', overflow: 'hidden' }}>
                    <ResultRow label={uiText(locale, '文件名', 'File name')} value={file?.name ?? ''} />
                    <ResultRow label={specText(locale, 'Type')} value={file?.type || uiText(locale, '未知', 'unknown')} />
                    <ResultRow label={specText(locale, 'Size')} value={file ? `${formatBytes(file.size)} (${file.size.toLocaleString()} B)` : ''} />
                    <ResultRow label={uiText(locale, '比例小数', 'Decimal ratio')} value={info.decimal} />
                    <ResultRow label={uiText(locale, '方向', 'Orientation')} value={info.orientation === 'landscape' ? uiText(locale, '横向', 'Landscape') : info.orientation === 'portrait' ? uiText(locale, '纵向', 'Portrait') : uiText(locale, '正方形', 'Square')} />
                  </div>
                </div>
              ) : error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '读取结果', 'Readout')}>
          <p className="ws-aside-hint">
            {uiText(locale, '通过浏览器解码图片直接读取真实像素尺寸，不依赖文件名，也不会上传。宽高比已约分为最简整数比。', 'Reads the true pixel dimensions from the browser-decoded image, not from the file name, with nothing uploaded. The aspect ratio is reduced to lowest integer terms.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!infoText} onClick={() => void actionsTool.copyResult()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!infoText} onClick={actionsTool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
