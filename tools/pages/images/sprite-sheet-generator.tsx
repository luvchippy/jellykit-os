'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Sheet { png: Blob; css: string; json: string; cols: number; rows: number; width: number; height: number; cell: number; }

function safeName(name: string, i: number): string {
  const base = name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return base || 'frame-' + i;
}

async function buildSheet(files: File[], maxCols: number, cell: number): Promise<Sheet> {
  const cols = Math.max(1, Math.min(maxCols, files.length));
  const rows = Math.max(1, Math.ceil(files.length / cols));
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const frames: { name: string; x: number; y: number; w: number; h: number; css: string }[] = [];
  for (let i = 0; i < files.length; i += 1) {
    const bmp = await createImageBitmap(files[i]);
    const x = (i % cols) * cell;
    const y = Math.floor(i / cols) * cell;
    const ratio = Math.min(cell / bmp.width, cell / bmp.height);
    const w = Math.max(1, Math.round(bmp.width * ratio));
    const h = Math.max(1, Math.round(bmp.height * ratio));
    ctx.drawImage(bmp, x + Math.round((cell - w) / 2), y + Math.round((cell - h) / 2), w, h);
    bmp.close();
    frames.push({ name: files[i].name, x, y, w: cell, h: cell, css: `sprite-${safeName(files[i].name, i)}-${i}` });
  }
  const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
  const css = ['.sprite { display: inline-block; background-image: url("sprite.png"); background-repeat: no-repeat; }', ...frames.map((f) => `.${f.css} { width: ${f.w}px; height: ${f.h}px; background-position: -${f.x}px -${f.y}px; }`)].join('\n');
  const json = JSON.stringify({ image: 'sprite.png', cell, columns: cols, rows, width: cols * cell, height: rows * cell, frames }, null, 2);
  return { png, css, json, cols, rows, width: cols * cell, height: rows * cell, cell };
}

/** Sprite Sheet Generator: pack every dropped frame into one PNG and emit matching CSS + JSON. */
export default function SpriteSheetGeneratorPage({ locale }: PageProps) {
  const tool = useTool('sprite-sheet-generator');
  const c = wsCopy(locale);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [pngUrl, setPngUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');
  const files = tool.files;
  const hasFiles = files.length > 0;
  const columns = Number(tool.opts.columns ?? 4);
  const cell = Number(tool.opts.cell ?? 128);

  useEffect(() => {
    if (!tool.spec || files.length === 0) { setSheet(null); setBusy(false); setErr(''); return; }
    let alive = true;
    setBusy(true);
    setErr('');
    const timer = window.setTimeout(() => {
      void buildSheet(files, columns, cell)
        .then((next) => { if (alive) setSheet(next); })
        .catch((e) => { if (alive) { setSheet(null); setErr(e instanceof Error ? e.message : String(e)); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 150);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [files, columns, cell, tool.spec]);

  useEffect(() => {
    if (!sheet) { setPngUrl(''); return; }
    const url = URL.createObjectURL(sheet.png);
    setPngUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [sheet]);

  const grid = useMemo(() => files.map((f, i) => ({ file: f, index: i })), [files]);

  if (!tool.spec) return <ToolLoading />;
  const removeAt = (i: number) => tool.setFiles(files.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= files.length) return;
    const next = files.slice();
    [next[i], next[j]] = [next[j], next[i]];
    tool.setFiles(next);
  };
  const copy = async (label: string, text: string) => {
    if (await copyText(text)) { setCopied(label); window.setTimeout(() => setCopied(''), 1200); }
  };
  const downloadAll = () => {
    if (!sheet) return;
    downloadBlob(sheet.png, 'sprite.png');
    downloadBlob(new Blob([sheet.css], { type: 'text/css;charset=utf-8' }), 'sprite.css');
    downloadBlob(new Blob([sheet.json], { type: 'application/json;charset=utf-8' }), 'sprite.json');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!sheet} onClick={downloadAll}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : sheet ? 'ok' : undefined}>
        {err ? err : !hasFiles ? c.dropHint : busy ? c.running : sheet ? `${files.length} ${uiText(locale, '帧', 'frames')} · ${sheet.cols}×${sheet.rows} · ${sheet.width}×${sheet.height} · ${formatBytes(sheet.png.size)}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '帧列表', 'Frames')}
            meta={hasFiles ? `${files.length}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加帧', 'Add more frames') : uiText(locale, '拖入图标或动画帧，或点击选择', 'Drop icons or animation frames, or click to choose')}
                hint={uiText(locale, '可多选，按列表顺序打包进精灵图', 'Multi-select; packed in list order')}
                onFiles={(picked) => { if (hasFiles) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
              {hasFiles ? (
                <div className="ws-filelist">
                  {grid.map(({ file, index }) => (
                    <div className="ws-file-row" key={`${file.name}-${index}`}>
                      <span className="ws-file-name"><span className="ws-file-index">{index + 1}</span>{file.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" aria-label="↑" title="↑" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                        <button className="ws-mini-btn" type="button" aria-label="↓" title="↓" disabled={index === files.length - 1} onClick={() => move(index, 1)}>↓</button>
                        <button className="ws-mini-btn" type="button" aria-label={c.remove} title={c.remove} onClick={() => removeAt(index)}><Icon name="close" size={12} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, '精灵图与代码', 'Sheet & code')}
              meta={sheet ? `${sheet.width}×${sheet.height}` : busy ? c.running : undefined}
              tools={sheet ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {sheet ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={pngUrl} alt="sprite.png" style={{ imageRendering: 'pixelated' }} /></div>
                  <div className="ws-keyval">
                    <div className="ws-keyval-head">
                      <span>sprite.css</span>
                      <button className="ws-mini-btn" type="button" onClick={() => void copy('css', sheet.css)}><Icon name={copied === 'css' ? 'check' : 'copy'} size={12} />{copied === 'css' ? c.copied : c.copy}</button>
                    </div>
                    <pre className="tk-pre" style={{ padding: 0, maxHeight: 150, overflow: 'auto' }}>{sheet.css}</pre>
                  </div>
                  <div className="ws-keyval">
                    <div className="ws-keyval-head">
                      <span>sprite.json</span>
                      <button className="ws-mini-btn" type="button" onClick={() => void copy('json', sheet.json)}><Icon name={copied === 'json' ? 'check' : 'copy'} size={12} />{copied === 'json' ? c.copied : c.copy}</button>
                    </div>
                    <pre className="tk-pre" style={{ padding: 0, maxHeight: 150, overflow: 'auto' }}>{sheet.json}</pre>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="layers" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '网格设置', 'Grid')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="columns" />
            <FieldControl tool={tool} locale={locale} name="cell" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '每帧等比缩放后居中放入单元格，同时生成 sprite.css 与 sprite.json。', 'Each frame is scaled to fit its cell, plus sprite.css and sprite.json.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!sheet} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!sheet} onClick={() => { if (sheet) downloadBlob(sheet.png, 'sprite.png'); }}>
            <Icon name="image" size={14} />sprite.png
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!sheet} onClick={() => { if (sheet) downloadBlob(new Blob([sheet.css], { type: 'text/css;charset=utf-8' }), 'sprite.css'); }}>
            <Icon name="code" size={14} />sprite.css
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!sheet} onClick={() => { if (sheet) downloadBlob(new Blob([sheet.json], { type: 'application/json;charset=utf-8' }), 'sprite.json'); }}>
            <Icon name="file-text" size={14} />sprite.json
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
