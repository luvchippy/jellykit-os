'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { applyOp } from '@/lib/ops/image';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { specText } from '@/lib/spec-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

const thumbGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 8 };
const thumbCard: CSSProperties = { margin: 0, border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' };
const thumbImg: CSSProperties = { width: '100%', height: 92, objectFit: 'contain', display: 'block', background: 'var(--surface-2)' };
const thumbCap: CSSProperties = { padding: '6px 8px', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink-2)' };
const badge: CSSProperties = { padding: '4px 9px', borderRadius: 7, background: 'var(--surface-2)', border: '1px solid var(--edge)', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 };

/** AVIF to PNG: batch decode-and-re-encode with thumbnail comparison. */
export default function AvifToPngPage({ locale }: PageProps) {
  const tool = useTool('avif-to-png', { auto: false });
  const c = wsCopy(locale);
  const [outFiles, setOutFiles] = useState<OutFile[]>([]);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrls, setSrcUrls] = useState<string[]>([]);
  const [outUrls, setOutUrls] = useState<string[]>([]);
  const seq = useRef(0);
  const files = tool.files;

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setSrcUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  useEffect(() => {
    const urls = outFiles.map((f) => URL.createObjectURL(f.blob));
    setOutUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [outFiles]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || files.length === 0) { setOutFiles([]); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next: OutFile[] = [];
        for (const file of files) next.push(...(await applyOp(file, 'convert', { ...tool.opts })));
        if (mine !== seq.current) return;
        setOutFiles(next);
      } catch (e) {
        if (mine !== seq.current) return;
        setOutFiles([]);
        setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (mine === seq.current) setComputing(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tool.spec, files, tool.opts]);

  const view: ToolEngine = {
    ...tool,
    result: outFiles.length ? { files: outFiles } : null,
    hasResult: outFiles.length > 0,
    busy: computing,
    error: err,
    downloadResult: () => outFiles.forEach((f) => downloadBlob(f.blob, f.name)),
  };

  if (!tool.spec) return <ToolLoading />;

  const hasFiles = files.length > 0;
  const outTotal = outFiles.reduce((s, f) => s + f.blob.size, 0);

  return (
    <>
      <ToolActions tool={view} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFiles.length ? 'ok' : undefined}>
        {err ? err : outFiles.length ? files.length + ' ' + uiText(locale, '张图片', 'images') + ' → PNG · ' + formatBytes(outTotal) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (hasFiles ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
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
                hint={uiText(locale, 'AVIF 图片，可多选', 'AVIF images — multi-select')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {hasFiles && (
                <div style={thumbGrid}>
                  {files.map((f, i) => (
                    <figure key={f.name + i} style={thumbCard}>
                      <img src={srcUrls[i]} alt={f.name} style={thumbImg} />
                      <figcaption style={thumbCap}>{f.name}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, '转换结果', 'Converted')}
              meta={computing ? c.running : outFiles.length ? outFiles.length + '/' + files.length : undefined}
              tools={outFiles.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={view.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {err ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{err}</div></div>
              ) : outFiles.length ? (
                <div className="ws-drop-body">
                  <div style={thumbGrid}>
                    {outFiles.map((f, i) => (
                      <figure key={f.name + i} style={thumbCard}>
                        <img src={outUrls[i]} alt={f.name} style={thumbImg} />
                        <figcaption style={thumbCap}>{f.name} · {formatBytes(f.blob.size)}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="ws-filelist">
                    {outFiles.map((f, i) => (
                      <div className="ws-file-row" key={f.name + i}>
                        <span className="ws-file-name"><Icon name="image" size={14} />{f.name}</span>
                        <span className="hint">{files[i] ? formatBytes(files[i].size) : ''} → {formatBytes(f.blob.size)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={computing ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '转换', 'Conversion')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={badge}>AVIF</span>
            <Icon name="arrow-right" size={14} />
            <span style={badge}>PNG</span>
          </div>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="format" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '在浏览器中解码 AVIF 后输出无损 PNG；每张图片单独转换。', 'AVIF is decoded in the browser and saved as lossless PNG; each image is converted separately.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFiles.length} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
