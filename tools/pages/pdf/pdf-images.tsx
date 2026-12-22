'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ImgOut { name: string; blob: Blob; width: number; height: number; kind: string }

function nameOf(value: unknown): string {
  if (!value) return '';
  const obj = value as { decodeText?: () => string };
  if (typeof obj.decodeText === 'function') return obj.decodeText();
  return String(value).replace(/^\//, '');
}

function numOf(value: unknown): number {
  const obj = value as { asNumber?: () => number } | undefined;
  return obj && typeof obj.asNumber === 'function' ? obj.asNumber() : 0;
}

async function inflateZlib(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Extract PDF Images: pulls embedded image XObjects (JPEG / basic Flate bitmaps), falling back to page renders. */
export default function PdfImagesPage({ locale }: PageProps) {
  const tool = useTool('pdf-images', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [images, setImages] = useState<ImgOut[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [runFor, setRunFor] = useState<File | null>(null);
  const pageFiles = tool.result?.files;

  useEffect(() => {
    if (!file) { setImages([]); setBusy(false); setError(''); setRunFor(null); return; }
    let cancelled = false;
    setImages([]);
    setRunFor(null);
    setBusy(true);
    setError('');
    (async () => {
      try {
        const { PDFDocument, PDFName, PDFDict, PDFRawStream, PDFArray, PDFRef } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const ctx = doc.context;
        const resolve = (value: unknown): unknown => (value instanceof PDFRef ? ctx.lookup(value) : value);
        const found: ImgOut[] = [];
        let index = 0;
        for (const [, obj] of ctx.enumerateIndirectObjects()) {
          if (!(obj instanceof PDFRawStream)) continue;
          const dict = obj.dict;
          if (nameOf(dict.get(PDFName.of('Subtype'))) !== 'Image') continue;
          const w = Math.round(numOf(dict.get(PDFName.of('Width'))));
          const h = Math.round(numOf(dict.get(PDFName.of('Height'))));
          if (!w || !h) continue;
          const rawFilter = dict.get(PDFName.of('Filter'));
          const filter = rawFilter ? resolve(rawFilter) : undefined;
          const filters: string[] = [];
          if (filter) {
            if (filter instanceof PDFName) filters.push(filter.decodeText());
            else if (filter instanceof PDFArray) {
              for (let i = 0; i < filter.size(); i++) filters.push(nameOf(resolve(filter.get(i))));
            }
          }
          const bytes = obj.contents;
          if (filters.includes('DCTDecode') || filters.includes('JPXDecode')) {
            const jpx = filters.includes('JPXDecode');
            index += 1;
            found.push({ name: `image-${index}.${jpx ? 'jp2' : 'jpg'}`, blob: new Blob([bytes as unknown as BlobPart], { type: jpx ? 'image/jp2' : 'image/jpeg' }), width: w, height: h, kind: jpx ? 'JPXDecode' : 'DCTDecode' });
            continue;
          }
          if (filters.length && !(filters.length === 1 && filters[0] === 'FlateDecode')) continue;
          if (dict.has(PDFName.of('DecodeParms')) || dict.has(PDFName.of('SMask'))) continue;
          const bpc = numOf(dict.get(PDFName.of('BitsPerComponent'))) || 8;
          if (bpc !== 8) continue;
          const cs = nameOf(resolve(dict.get(PDFName.of('ColorSpace'))));
          const channels = cs === 'DeviceGray' ? 1 : cs === 'DeviceRGB' ? 3 : 0;
          if (!channels) continue;
          try {
            const raw = filters.includes('FlateDecode') ? await inflateZlib(bytes) : bytes;
            if (raw.length < w * h * channels) continue;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const g = canvas.getContext('2d');
            if (!g) continue;
            const imageData = g.createImageData(w, h);
            const data = imageData.data;
            for (let i = 0; i < w * h; i++) {
              const src = i * channels;
              const dst = i * 4;
              if (channels === 1) {
                data[dst] = raw[src]; data[dst + 1] = raw[src]; data[dst + 2] = raw[src];
              } else {
                data[dst] = raw[src]; data[dst + 1] = raw[src + 1]; data[dst + 2] = raw[src + 2];
              }
              data[dst + 3] = 255;
            }
            g.putImageData(imageData, 0, 0);
            const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
            if (blob) { index += 1; found.push({ name: `image-${index}.png`, blob, width: w, height: h, kind: 'FlateDecode' }); }
          } catch { /* unsupported colour space / predictor: skip */ }
        }
        if (cancelled) return;
        setImages(found);
        if (found.length === 0) { setRunFor(file); void tool.run(); }
      } catch (e) {
        if (!cancelled) { setImages([]); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const imageUrls = useMemo(() => images.map((img) => URL.createObjectURL(img.blob)), [images]);
  useEffect(() => () => { imageUrls.forEach((url) => URL.revokeObjectURL(url)); }, [imageUrls]);
  const pageList = runFor === file && pageFiles ? pageFiles : [];
  const pageUrls = useMemo(() => pageList.map((item) => URL.createObjectURL(item.blob)), [pageList]);
  useEffect(() => () => { pageUrls.forEach((url) => URL.revokeObjectURL(url)); }, [pageUrls]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-images')!, locale);
  const total = images.length + pageList.length;
  const running = busy || tool.busy;
  const anyError = error || tool.error;
  const downloadAll = () => {
    if (images.length) images.forEach((img) => downloadBlob(img.blob, img.name));
    else pageList.forEach((item) => downloadBlob(item.blob, item.name));
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!total} onClick={downloadAll}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={anyError ? 'error' : total ? 'ok' : undefined}>
        {anyError ? anyError : running ? c.running : total ? `${images.length} ${uiText(locale, '张嵌入图片', 'embedded images')}${pageList.length ? ` · ${pageList.length} ${uiText(locale, '张页面图', 'page renders')}` : ''}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={total ? `${total} ${uiText(locale, '张图片', 'images')}` : running ? c.running : undefined}
              tools={total ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {total ? (
                <div className="ws-drop-body">
                  {images.length > 0 && (
                    <>
                      <div className="ws-aside-hint">{uiText(locale, '嵌入图片（直接从 PDF 对象中提取）', 'Embedded images (extracted directly from PDF objects)')}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                        {images.map((img, i) => (
                          <div key={img.name + i} style={{ border: '1px solid var(--edge)', borderRadius: 8, overflow: 'hidden', background: 'var(--surface-2)', display: 'flex', flexDirection: 'column' }}>
                            <img src={imageUrls[i]} alt={img.name} style={{ width: '100%', height: 120, objectFit: 'contain', background: '#fff', display: 'block' }} />
                            <div style={{ padding: '6px 8px', display: 'grid', gap: 3 }}>
                              <span className="mono" style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={img.name}>{img.name}</span>
                              <span className="hint" style={{ fontSize: 10.5 }}>{img.width}×{img.height} · {formatBytes(img.blob.size)} · {img.kind}</span>
                              <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(img.blob, img.name)}>{c.download}</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {pageList.length > 0 && (
                    <>
                      <div className="ws-aside-hint">{uiText(locale, '页面渲染图（pdf.js 渲染）', 'Page renders (rendered with pdf.js)')}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                        {pageList.map((item, i) => (
                          <div key={item.name + i} style={{ border: '1px solid var(--edge)', borderRadius: 8, overflow: 'hidden', background: 'var(--surface-2)', display: 'flex', flexDirection: 'column' }}>
                            <img src={pageUrls[i]} alt={item.name} style={{ width: '100%', height: 120, objectFit: 'contain', background: '#fff', display: 'block' }} />
                            <div style={{ padding: '6px 8px', display: 'grid', gap: 3 }}>
                              <span className="mono" style={{ fontSize: 11 }}>{item.name}</span>
                              <span className="hint" style={{ fontSize: 10.5 }}>{formatBytes(item.blob.size)}</span>
                              <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(item.blob, item.name)}>{c.download}</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <WsEmpty icon="image" title={running ? c.running : c.emptyResultTitle} body={uiText(locale, '正在提取嵌入图片；如果没有找到，会自动把每一页渲染成图片。', 'Extracting embedded images; if none are found, each page is rendered to an image automatically.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '提取结果', 'Extraction')}>
          <ResultRow label={uiText(locale, '嵌入图片', 'Embedded images')} value={String(images.length)} />
          <ResultRow label={uiText(locale, '页面渲染图', 'Page renders')} value={String(pageList.length)} />
        </WsSection>
        <WsSection title={uiText(locale, '页面渲染选项', 'Page render options')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="format" />
            <FieldControl tool={tool} locale={locale} name="scale" />
          </div>
          <button className="btn ws-btn-full" type="button" style={{ marginTop: 8 }} disabled={!file || tool.busy} onClick={() => { if (file) { setRunFor(file); void tool.run(); } }}>
            <Icon name="image" size={14} />{tool.busy ? c.running : uiText(locale, '渲染页面为图片', 'Render pages to images')}
          </button>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!total} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '优先提取 PDF 里嵌入的图片对象（JPEG 直接导出，基础 Flate 位图转 PNG）；无法提取时自动回退为逐页渲染，格式与缩放可在上面调整。', 'Embedded image objects are extracted first (JPEG saved directly, basic Flate bitmaps converted to PNG); otherwise it falls back to rendering each page, with format and scale adjustable above.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}