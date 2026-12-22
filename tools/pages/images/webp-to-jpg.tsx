'use client';

import { useEffect, useState } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ExtraItem { file: File; out?: OutFile; outUrl?: string; error?: string; }

/** WebP to JPG: batch convert to JPEG; results are shown as a thumbnail grid with size deltas. */
export default function WebpToJpgPage({ locale }: PageProps) {
  const tool = useTool('webp-to-jpg');
  const c = wsCopy(locale);
  const [outUrl, setOutUrl] = useState('');
  const [extra, setExtra] = useState<ExtraItem[]>([]);
  const files = tool.files;
  const firstOut = tool.result?.files?.[0];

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
        {tool.error ? tool.error : !hasFiles ? c.dropHint : `${done}/${rows.length} ${uiText(locale, '已转为 JPG', 'converted to JPG')} · ${formatBytes(totalIn)} → ${formatBytes(totalOut)}`}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'WebP 图片', 'WebP images')}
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
                label={hasFiles ? uiText(locale, '继续添加 WebP', 'Add more WebP files') : uiText(locale, '拖入 WebP 图片，或点击选择', 'Drop WebP images, or click to choose')}
                hint={uiText(locale, '可多选，批量转换为 JPG', 'Multi-select to convert in batch')}
                onFiles={(picked) => { if (hasFiles) tool.addFiles(picked); else tool.setFiles(picked); }}
              />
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
              title={uiText(locale, 'JPG 结果', 'JPG results')}
              meta={done > 0 ? `${done}/${rows.length}` : tool.busy ? c.running : undefined}
              tools={done > 0 ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {done > 0 ? (
                <div className="ws-drop-body">
                  <div className="tk-result-grid">
                    {rows.map((r, i) => (
                      <div className="tk-result-tile" key={`${r.file.name}-tile-${i}`}>
                        <span>{r.out?.name ?? r.file.name}</span>
                        {r.outUrl ? <img src={r.outUrl} alt={r.out?.name ?? ''} style={{ width: '100%', height: 96, objectFit: 'contain', borderRadius: 8, background: 'repeating-conic-gradient(var(--surface-2) 0% 25%, var(--field) 0% 50%) 50% / 14px 14px' }} /> : null}
                        <small>{r.error ? r.error : r.out ? `${formatBytes(r.file.size)} → ${formatBytes(r.out.blob.size)}` : c.running}</small>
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
        <WsSection title={uiText(locale, 'JPG 说明', 'About JPG')}>
          <div className="tk-result-tile">
            <span>{uiText(locale, '输出', 'Output')}</span>
            <strong>JPEG</strong>
            <small>{uiText(locale, 'JPG 不支持透明，透明区域会变成黑色背景', 'JPG has no transparency; transparent areas become black')}</small>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '每个文件独立转换，文件顺序保持不变。', 'Each file is converted independently, keeping the original order.')}</p>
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
