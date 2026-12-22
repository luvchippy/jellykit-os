'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { specText } from '@/lib/spec-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

const CELL = 240;
const PAD = 12;
const LABEL_H = 26;

const srcGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 };
const srcCard: CSSProperties = { margin: 0, border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' };
const srcImg: CSSProperties = { width: '100%', height: 84, objectFit: 'cover', display: 'block' };
const srcCap: CSSProperties = { padding: '5px 7px', fontSize: 10.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink-2)' };
const removeBtn: CSSProperties = { position: 'absolute', top: 4, right: 4, width: 22, height: 22, display: 'grid', placeItems: 'center', borderRadius: 6, border: '1px solid var(--edge)', background: 'var(--surface)', color: 'var(--ink-2)' };

interface Sheet {
  file: OutFile;
  width: number;
  height: number;
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Lay the images out in a captioned grid, in list order. */
async function makeContactSheet(files: File[], columns: number): Promise<Sheet> {
  const cols = Math.max(1, Math.min(10, Math.round(columns || 4)));
  const rows = Math.ceil(files.length / cols);
  const width = cols * CELL + (cols + 1) * PAD;
  const height = rows * (CELL + LABEL_H) + (rows + 1) * PAD;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < files.length; i++) {
    const r = Math.floor(i / cols);
    const cIdx = i % cols;
    const x = PAD + cIdx * (CELL + PAD);
    const y = PAD + r * (CELL + LABEL_H + PAD);
    const bitmap = await createImageBitmap(files[i]);
    const ratio = Math.min(CELL / bitmap.width, CELL / bitmap.height);
    const dw = bitmap.width * ratio;
    const dh = bitmap.height * ratio;
    ctx.fillStyle = '#f1f4fb';
    ctx.fillRect(x, y, CELL, CELL);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, x + (CELL - dw) / 2, y + (CELL - dh) / 2, dw, dh);
    bitmap.close();
    ctx.fillStyle = '#1b2a6b';
    ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const raw = files[i].name;
    const label = raw.length > 30 ? raw.slice(0, 27) + '…' : raw;
    ctx.fillText(label, x + CELL / 2, y + CELL + LABEL_H / 2);
  }
  const blob = await toPng(canvas);
  return { file: { name: 'contact-sheet.png', blob }, width, height };
}

/** Contact Sheet: drop many images, reorder by removing, and get one captioned grid PNG. */
export default function ContactSheetPage({ locale }: PageProps) {
  const tool = useTool('contact-sheet', { auto: false });
  const c = wsCopy(locale);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrls, setSrcUrls] = useState<string[]>([]);
  const [outUrl, setOutUrl] = useState('');
  const seq = useRef(0);
  const files = tool.files;
  const cols = Number(tool.opts.columns ?? 4);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setSrcUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  useEffect(() => {
    if (!sheet) { setOutUrl(''); return; }
    const url = URL.createObjectURL(sheet.file.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [sheet]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || files.length === 0) { setSheet(null); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next = await makeContactSheet(files, cols);
        if (mine !== seq.current) return;
        setSheet(next);
      } catch (e) {
        if (mine !== seq.current) return;
        setSheet(null);
        setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (mine === seq.current) setComputing(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tool.spec, files, cols]);

  const view: ToolEngine = {
    ...tool,
    result: sheet ? { files: [sheet.file] } : null,
    hasResult: Boolean(sheet),
    busy: computing,
    error: err,
    downloadResult: () => { if (sheet) downloadBlob(sheet.file.blob, sheet.file.name); },
  };

  if (!tool.spec) return <ToolLoading />;

  const hasFiles = files.length > 0;
  const removeAt = (index: number) => tool.setFiles(files.filter((_, j) => j !== index));

  return (
    <>
      <ToolActions tool={view} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : sheet ? 'ok' : undefined}>
        {err ? err : sheet ? files.length + ' ' + uiText(locale, '张图片', 'images') + ' · ' + cols + ' ' + uiText(locale, '列', 'columns') + ' · ' + sheet.width + '×' + sheet.height + ' · ' + formatBytes(sheet.file.blob.size) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (hasFiles ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '源文件', 'Source files')}
            meta={hasFiles ? files.length + ' ' + uiText(locale, '张图片', 'images') : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (hasFiles ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加图片', 'Add more images') : uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')}
                hint={uiText(locale, '按列表顺序排入网格，可多选', 'Arranged in list order — multi-select supported')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {hasFiles && (
                <div style={srcGrid}>
                  {files.map((f, i) => (
                    <div key={f.name + i} style={{ position: 'relative' }}>
                      <figure style={srcCard}>
                        <img src={srcUrls[i]} alt={f.name} style={srcImg} />
                        <figcaption style={srcCap}>{i + 1}. {f.name}</figcaption>
                      </figure>
                      <button type="button" title={c.remove} aria-label={c.remove} style={removeBtn} onClick={() => removeAt(i)}>
                        <Icon name="close" size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={c.result}
              meta={sheet ? sheet.width + '×' + sheet.height : computing ? c.running : undefined}
              tools={sheet ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={view.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {err ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{err}</div></div>
              ) : outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={sheet?.file.name ?? ''} /></div></div>
              ) : (
                <WsEmpty icon="image" title={computing ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Columns')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="columns" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '每张图片按列表顺序排入网格，文件名显示在图片下方；点缩略图右上角的 × 可移除。', 'Images fill the grid in list order with filenames below; use × on a thumbnail to remove it.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!sheet} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '每个格子 240px，白底，按列数自动换行。', 'Each cell is 240px on white, wrapping automatically by column count.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
