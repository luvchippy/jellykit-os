'use client';

import { useEffect, useState } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ExtraItem { file: File; out?: OutFile; outUrl?: string; error?: string; }

/** PNG to WebP: batch converter; the first file streams through the engine, the rest are processed one by one. */
export default function PngToWebpPage({ locale }: PageProps) {
  const tool = useTool('png-to-webp');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [extra, setExtra] = useState<ExtraItem[]>([]);
  const files = tool.files;
  const first = files[0];
  const firstOut = tool.result?.files?.[0];

  useEffect(() => {
    if (!first) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(first);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [first]);

  useEffect(() => {
    if (!firstOut) { setOutUrl(''); return; }
    const url = URL.createObjectURL(firstOut.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [firstOut]);

  useEffect(() => {
    const rest = files.slice(1);
    if (!tool.spec || rest.length === 0) { setExtra([]); return; }
    const spec = tool.spec;
    const opts = tool.opts;
    let alive = true;
    const urls: string[] = [];
    void (async () => {
      const list: ExtraItem[] = [];
      for (const file of rest) {
        try {
          const res = await spec.run({ text: '', files: [file], opts });
          const out = res.files?.[0];
          let url: string | undefined;
          if (out) { url = URL.createObjectURL(out.blob); urls.push(url); }
          list.push({ file, out, outUrl: url });
        } catch (e) {
          list.push({ file, error: e instanceof Error ? e.message : String(e) });
        }
      }
      if (alive) setExtra(list);
    })();
    return () => { alive = false; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [files, tool.opts, tool.spec]);

  if (!tool.spec) return <ToolLoading />;
  const hasFiles = files.length > 0;
  const rows: ExtraItem[] = files.map((file, i) => (i === 0 ? { file, out: firstOut, outUrl } : (extra[i - 1] ?? { file })));
  const done = rows.filter((r) => r.out).length;
  const totalIn = rows.reduce((sum, r) => sum + r.file.size, 0);
  const totalOut = rows.reduce((sum, r) => sum + (r.out?.blob.size ?? 0), 0);
  const saved = totalIn > 0 && done > 0 ? Math.round((1 - totalOut / totalIn) * 100) : 0;
  const quality = Number(tool.opts.quality ?? 80);

  const removeAt = (idx: number) => tool.setFiles(files.filter((_, i) => i !== idx));
  const downloadAll = () => { rows.forEach((r) => { if (r.out) downloadBlob(r.out.blob, r.out.name); }); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false}>
        {hasFiles ? (
          <button className="ws-act ws-act-primary" type="button" disabled={done === 0} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        ) : null}
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : done > 0 ? 'ok' : undefined}>
        {tool.error ? tool.error : !hasFiles ? c.dropHint : tool.busy && done === 0 ? c.running : `${done}/${rows.length} ${uiText(locale, '已转换', 'converted')} · ${formatBytes(totalIn)} → ${formatBytes(totalOut)} · ${saved}% ${uiText(locale, '更小', 'smaller')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'PNG 图片', 'PNG images')}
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
                label={hasFiles ? uiText(locale, '继续添加 PNG', 'Add more PNGs') : uiText(locale, '拖入 PNG 图片，或点击选择', 'Drop PNG images, or click to choose')}
                hint={uiText(locale, '可多选，批量转换为 WebP', 'Multi-select to convert in batch')}
                onFiles={(picked) => { if (hasFiles) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={first?.name ?? ''} /></div> : null}
              {hasFiles ? (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={`${f.name}-${i}`}>
                      <span className="ws-file-name"><Icon name="image" size={14} />{f.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" aria-label={c.remove} title={c.remove} onClick={() => removeAt(i)}><Icon name="close" size={12} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, 'WebP 结果', 'WebP results')}
              meta={done > 0 ? `${done}/${rows.length} · ${formatBytes(totalOut)}` : tool.busy ? c.running : undefined}
              tools={done > 0 ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={firstOut?.name ?? 'WebP'} /></div>
                  <div className="ws-filelist">
                    {rows.map((r, i) => (
                      <div className="ws-file-row" key={`${r.file.name}-out-${i}`}>
                        <span className="ws-file-name"><Icon name="image" size={14} />{r.out?.name ?? r.file.name}</span>
                        <span className="ws-file-actions">
                          {r.error ? <span className="hint">{r.error}</span> : r.out ? (
                            <>
                              <span className="hint">{formatBytes(r.file.size)} → {formatBytes(r.out.blob.size)}</span>
                              <button className="ws-mini-btn" type="button" aria-label={c.download} title={c.download} onClick={() => downloadBlob(r.out!.blob, r.out!.name)}><Icon name="download" size={12} /></button>
                            </>
                          ) : <span className="hint">{c.running}</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, 'WebP 设置', 'WebP settings')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="quality" />
          </div>
          <div className="tk-result-tile" style={{ marginTop: 12 }}>
            <span>{specText(locale, 'Format')}</span>
            <strong>WebP</strong>
            <small>{uiText(locale, '当前质量', 'Quality')} {quality}%</small>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, 'WebP 通常比 PNG 小很多，并保留透明通道。', 'WebP is usually much smaller than PNG and keeps transparency.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={done === 0} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!hasFiles} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
