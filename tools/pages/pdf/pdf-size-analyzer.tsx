'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface SizeStats {
  total: number;
  images: number;
  imageBytes: number;
  fonts: number;
  pageObjects: number;
  objectStreams: boolean;
}

/** PDF Size Analyzer: stat tiles, a size breakdown bar and the engine's raw report. */
export default function PdfSizeAnalyzerPage({ locale }: PageProps) {
  const tool = useTool('pdf-size-analyzer');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [stats, setStats] = useState<SizeStats | null>(null);
  const report = tool.result?.text ?? '';
  const rows = useMemo(() => report.split('\n').filter(Boolean).map((line) => {
    const idx = line.indexOf(':');
    return idx > 0 ? { key: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() } : { key: '', value: line };
  }).filter((row) => row.key), [report]);

  useEffect(() => {
    if (!file) { setStats(null); return; }
    let alive = true;
    file.arrayBuffer().then((buf) => {
      if (!alive) return;
      const text = new TextDecoder('latin1').decode(buf);
      let images = 0;
      let imageBytes = 0;
      const re = /\/Subtype\s*\/Image\b/g;
      let match: RegExpExecArray | null;
      while ((match = re.exec(text))) {
        images++;
        const slice = text.slice(match.index, match.index + 600);
        const len = /\/Length\s+(\d+)/.exec(slice);
        if (len) imageBytes += Number(len[1]);
      }
      const fonts = Math.max((text.match(/\/Type\s*\/Font\b/g) ?? []).length, (text.match(/\/BaseFont\s*\/[^\s/<>]+/g) ?? []).length);
      const pageObjects = (text.match(/\/Type\s*\/Page\b/g) ?? []).length;
      setStats({
        total: buf.byteLength,
        images,
        imageBytes: Math.min(imageBytes, buf.byteLength),
        fonts,
        pageObjects,
        objectStreams: /\/Type\s*\/ObjStm\b/.test(text),
      });
    }).catch(() => { if (alive) setStats(null); });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-size-analyzer')!, locale);
  const pages = Number(rows.find((r) => r.key === 'pages')?.value ?? 0) || stats?.pageObjects || 0;
  const total = stats?.total ?? file?.size ?? 0;
  const imageBytes = stats?.imageBytes ?? 0;
  const otherBytes = Math.max(0, total - imageBytes);
  const pct = (bytes: number) => (total ? Math.min(100, (bytes / total) * 100) : 0);
  const avg = pages && total ? total / pages : 0;
  const bars = [
    { label: uiText(locale, '图片对象', 'Image objects'), bytes: imageBytes, color: 'var(--accent)' },
    { label: uiText(locale, '其他内容（页面 / 字体 / 文本）', 'Other content (pages, fonts, text)'), bytes: otherBytes, color: 'var(--ink-3)' },
  ];
  const tiles = [
    { label: specText(locale, 'Size'), value: formatBytes(total), note: `${total.toLocaleString()} B` },
    { label: specText(locale, 'Pages'), value: String(pages || '—'), note: stats?.objectStreams ? uiText(locale, '含对象流', 'with object streams') : '' },
    { label: uiText(locale, '平均每页', 'Average / page'), value: avg ? formatBytes(avg) : '—', note: pages ? `${pages} ${specText(locale, 'Pages')}` : '' },
    { label: uiText(locale, '图片', 'Images'), value: String(stats?.images ?? '—'), note: stats ? formatBytes(imageBytes) : '' },
    { label: uiText(locale, '字体', 'Fonts'), value: String(stats?.fonts ?? '—'), note: uiText(locale, '个字体对象', 'font objects') },
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={true} />
      <ToolStatus tone={tool.error ? 'error' : stats ? 'ok' : undefined}>
        {tool.error ? tool.error : stats ? `${formatBytes(total)} · ${pages} ${specText(locale, 'Pages')} · ${stats.images} ${uiText(locale, '张图片', 'images')} · ${stats.fonts} ${uiText(locale, '个字体', 'fonts')}` : c.dropHint}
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
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && stats && (
                <>
                  <div className="ws-stat-grid">
                    {tiles.map((tile) => (
                      <div className="ws-stat" key={tile.label}><span>{tile.label}</span><strong>{tile.value}</strong>{tile.note && <small className="hint">{tile.note}</small>}</div>
                    ))}
                  </div>
                  <div style={{ padding: '12px 14px', border: '1px solid var(--edge)', borderRadius: 'var(--r)', background: 'var(--surface)' }}>
                    <div className="label" style={{ marginBottom: 8 }}>{uiText(locale, '体积构成（估算）', 'Size breakdown (estimated)')}</div>
                    <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', background: 'var(--surface-2)', marginBottom: 10 }}>
                      {bars.map((bar) => bar.bytes > 0 ? <div key={bar.label} title={`${bar.label}: ${formatBytes(bar.bytes)}`} style={{ width: `${Math.max(1, pct(bar.bytes))}%`, background: bar.color }} /> : null)}
                    </div>
                    <div className="ws-fields">
                      {bars.map((bar) => (
                        <div key={bar.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 12.5 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><i style={{ width: 9, height: 9, borderRadius: 2, background: bar.color, display: 'inline-block' }} />{bar.label}</span>
                          <strong className="mono">{formatBytes(bar.bytes)} · {pct(bar.bytes).toFixed(1)}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="ws-aside-hint">{uiText(locale, '图片体积根据 /Subtype /Image 字典附近的 /Length 估算；压缩对象流中的字体会被计入“其他内容”。', 'Image size is estimated from /Length near /Subtype /Image dictionaries; fonts inside compressed object streams are counted under “other content”.')}</p>
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={report ? `${rows.length} ${c.lines}` : tool.busy ? c.running : undefined}
            >
              <div className="ws-drop-body">
                {rows.length ? (
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                    {rows.map((row, i) => (
                      <div className="tk-result-row" key={row.key + i}><span>{row.key}</span><strong className="mono">{row.value}</strong></div>
                    ))}
                  </div>
                ) : (
                  <WsEmpty icon="database" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
                )}
                {rows.length > 0 && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文件读数', 'File readings')}>
          <div className="ws-fields">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Size')}</span><strong className="mono">{formatBytes(total)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Pages')}</span><strong className="mono">{pages || '—'}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '平均每页', 'Average / page')}</span><strong className="mono">{avg ? formatBytes(avg) : '—'}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!report} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.export}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '如果图片占了绝大部分体积，用“压缩 PDF”或降低图片分辨率通常最有效。', 'If images dominate the size, compressing the PDF or lowering image resolution usually helps most.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
