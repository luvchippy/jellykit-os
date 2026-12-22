'use client';

import { useEffect, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { OutFile } from '@/lib/runner/types';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

async function imageToPngBytes(file: File): Promise<ArrayBuffer> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image ' + file.name))), 'image/png');
  });
  return blob.arrayBuffer();
}

export default function ImagesToPdfPage({ locale }: PageProps) {
  const tool = useTool('images-to-pdf');
  const c = wsCopy(locale);
  const files = tool.files;
  const [localOut, setLocalOut] = useState<OutFile | null>(null);
  const [localBusy, setLocalBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const [thumbs, setThumbs] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setThumbs(urls);
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [files]);

  useEffect(() => {
    if (!files.length) { setLocalOut(null); setLocalBusy(false); setLocalError(''); return; }
    const needsConversion = files.some((f) => f.type !== 'image/png' && f.type !== 'image/jpeg');
    if (!needsConversion) { setLocalOut(null); setLocalBusy(false); setLocalError(''); return; }
    let alive = true;
    setLocalBusy(true);
    setLocalError('');
    (async () => {
      try {
        const doc = await PDFDocument.create();
        for (const file of files) {
          let bytes: ArrayBuffer;
          let kind: 'png' | 'jpg';
          if (file.type === 'image/png') { bytes = await file.arrayBuffer(); kind = 'png'; }
          else if (file.type === 'image/jpeg') { bytes = await file.arrayBuffer(); kind = 'jpg'; }
          else { bytes = await imageToPngBytes(file); kind = 'png'; }
          const image = kind === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
          const page = doc.addPage([image.width * scale, image.height * scale]);
          page.drawImage(image, { x: 0, y: 0, width: image.width * scale, height: image.height * scale });
        }
        const saved = await doc.save();
        const blob = new Blob([saved as unknown as BlobPart], { type: 'application/pdf' });
        if (alive) setLocalOut({ name: 'images.pdf', blob });
      } catch (e) {
        if (alive) setLocalError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setLocalBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [files]);

  const outFile = localOut ?? tool.result?.files?.[0] ?? null;
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  const busy = tool.busy || localBusy;
  const converting = files.some((f) => f.type !== 'image/png' && f.type !== 'image/jpeg');
  const error = converting ? (localBusy ? '' : localError) : tool.error;

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('images-to-pdf')!, locale);
  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    tool.setFiles(next);
  };
  const remove = (index: number) => tool.setFiles(files.filter((_, i) => i !== index));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) + ' · ' + files.length + ' ' + uiText(locale, '张图片', 'images') : files.length ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (files.length ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '图片', 'Images')}
            meta={files.length ? files.length + ' ' + uiText(locale, '张', 'files') : undefined}
            tools={files.length ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (files.length ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept="image/*"
                multiple
                label={uiText(locale, '拖入图片，或点击选择', 'Drop images here, or click to choose')}
                hint={uiText(locale, '支持 PNG、JPEG、WebP 等；按列表顺序拼接', 'PNG, JPEG, WebP and more — combined in list order')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {files.length > 0 && (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={f.name + i}>
                      <span className="ws-file-name">
                        <b className="ws-file-index">{i + 1}</b>
                        {thumbs[i] ? <img src={thumbs[i]} alt="" style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--edge)', flex: 'none' }} /> : <Icon name="image" size={14} />}
                        {f.name}
                      </span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={uiText(locale, '上移', 'Move up')}>↑</button>
                        <button className="ws-mini-btn" type="button" disabled={i === files.length - 1} onClick={() => move(i, 1)} aria-label={uiText(locale, '下移', 'Move down')}>↓</button>
                        <button className="ws-mini-btn" type="button" onClick={() => remove(i)}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {files.length > 0 && (
            <WsPanel
              title={c.result}
              meta={outFile ? formatBytes(outFile.blob.size) : busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(outFile.blob, outFile.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outPreview ? (
                <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
              ) : (
                <WsEmpty icon="file-text" title={busy ? c.running : c.emptyResultTitle} body={error || c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Notes')}>
          <p className="ws-aside-hint">
            {uiText(locale, '每张图片一页，长边最多 1600 px。WebP 等格式会先在本地转成 PNG 再写入 PDF。', 'One page per image, longest side capped at 1600 px. WebP and other formats are converted to PNG locally before being embedded.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!files.length} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">images-to-pdf</dd></div>
            <div><dt>{c.inputType}</dt><dd>{uiText(locale, '图片', 'Images')}</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
