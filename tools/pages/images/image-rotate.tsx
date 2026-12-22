'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Image Rotator: rotate with the engine, then optionally mirror horizontally or vertically on top. */
export default function ImageRotatePage({ locale }: PageProps) {
  const tool = useTool('image-rotate');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [flipped, setFlipped] = useState<{ src: Blob; blob: Blob } | null>(null);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile || (!flipH && !flipV)) { setFlipped(null); return; }
    let alive = true;
    setFlipped(null);
    (async () => {
      const bmp = await createImageBitmap(outFile.blob);
      const cv = document.createElement('canvas');
      cv.width = bmp.width; cv.height = bmp.height;
      const ctx = cv.getContext('2d')!;
      ctx.translate(flipH ? cv.width : 0, flipV ? cv.height : 0);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(bmp, 0, 0);
      bmp.close();
      const blob = await new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
      if (alive) setFlipped({ src: outFile.blob, blob });
    })().catch(() => { if (alive) setFlipped(null); });
    return () => { alive = false; };
  }, [outFile, flipH, flipV]);

  const flippedNow = (flipH || flipV) && flipped && outFile && flipped.src === outFile.blob ? flipped.blob : null;
  const finalBlob = flippedNow ?? outFile?.blob ?? null;
  const finalName = outFile ? (flippedNow ? outFile.name.replace(/\.[^.]+$/, '') + '-flip.png' : outFile.name) : '';

  useEffect(() => {
    if (!finalBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(finalBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [finalBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-rotate')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const angle = String(tool.opts.angle ?? '90');
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const download = () => { if (finalBlob) downloadBlob(finalBlob, finalName || 'rotated.png'); };
  const flipText = [flipH ? uiText(locale, '水平翻转', 'flip H') : '', flipV ? uiText(locale, '垂直翻转', 'flip V') : ''].filter(Boolean).join(' + ');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!finalBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : finalBlob ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : finalBlob ? `${finalName} · ${angle}°${flipText ? ' · ' + flipText : ''} · ${formatBytes(finalBlob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setFlipH(false); setFlipV(false); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={pick} />}
              {hasFile && srcUrl && (
                <>
                  <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换图片', 'Replace image')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={finalBlob ? formatBytes(finalBlob.size) : tool.busy ? c.running : undefined}
              tools={finalBlob ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={title} /></div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Angle')}>
          <FieldControl tool={tool} locale={locale} name="angle" />
        </WsSection>
        <WsSection title={uiText(locale, '翻转', 'Flip')}>
          <WsSwitch checked={flipH} onChange={setFlipH} label={uiText(locale, '水平翻转', 'Flip horizontally')} />
          <WsSwitch checked={flipV} onChange={setFlipV} label={uiText(locale, '垂直翻转', 'Flip vertically')} />
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '先按角度旋转，再做镜像翻转。', 'Rotation is applied first, then the mirror flips.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!finalBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
