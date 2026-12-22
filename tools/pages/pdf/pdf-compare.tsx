'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface PageDiff { page: number; score: number; onlyA?: boolean; onlyB?: boolean; }
type ViewMode = 'side' | 'overlay' | 'diff' | 'blink';

function containDraw(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, W: number, H: number): void {
  const scale = Math.min(W / src.width, H / src.height);
  const dw = src.width * scale;
  const dh = src.height * scale;
  ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
}

async function renderPageCanvas(page: any, maxW: number, maxH: number): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(maxW / base.width, maxH / base.height, 1.6);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is not available');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas;
}

function commonSize(a: HTMLCanvasElement | null, b: HTMLCanvasElement | null, maxW = 520): { W: number; H: number } {
  const aspectA = a ? a.height / a.width : 0;
  const aspectB = b ? b.height / b.width : 0;
  const aspect = Math.max(aspectA, aspectB, 0.2);
  const W = maxW;
  return { W, H: Math.max(120, Math.round(W * aspect)) };
}

function toCommon(src: HTMLCanvasElement, W: number, H: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    containDraw(ctx, src, W, H);
  }
  return c;
}

function diffCanvases(a: HTMLCanvasElement, b: HTMLCanvasElement): number {
  const { W, H } = commonSize(a, b, 420);
  const A = toCommon(a, W, H);
  const B = toCommon(b, W, H);
  const da = A.getContext('2d')?.getImageData(0, 0, W, H).data;
  const db = B.getContext('2d')?.getImageData(0, 0, W, H).data;
  if (!da || !db) return 0;
  let sum = 0;
  for (let i = 0; i < da.length; i += 4) {
    sum += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
  }
  return sum / (W * H * 3 * 255);
}

export default function PdfComparePage({ locale }: PageProps) {
  const tool = useTool('pdf-compare', { auto: false });
  const c = wsCopy(locale);
  const fileA = tool.files[0];
  const [fileB, setFileB] = useState<File | null>(null);
  const [diffs, setDiffs] = useState<PageDiff[]>([]);
  const [pagesA, setPagesA] = useState(0);
  const [pagesB, setPagesB] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [mode, setMode] = useState<ViewMode>('side');
  const [blinkOn, setBlinkOn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const docsRef = useRef<{ a: any; b: any }>({ a: null, b: null });
  const cacheRef = useRef<{ page: number; a: HTMLCanvasElement | null; b: HTMLCanvasElement | null } | null>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!fileA || !fileB) {
      docsRef.current = { a: null, b: null };
      cacheRef.current = null;
      setDiffs([]);
      setPagesA(0);
      setPagesB(0);
      setReady(false);
      setLoading(false);
      setError('');
      setPageIdx(0);
      return;
    }
    let alive = true;
    cacheRef.current = null;
    setLoading(true);
    setError('');
    setReady(false);
    setDiffs([]);
    setPageIdx(0);
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
        const [a, b] = await Promise.all([
          pdfjs.getDocument({ data: new Uint8Array(await fileA.arrayBuffer()) }).promise,
          pdfjs.getDocument({ data: new Uint8Array(await fileB.arrayBuffer()) }).promise,
        ]);
        if (!alive) { void (a as any).destroy?.(); void (b as any).destroy?.(); return; }
        docsRef.current = { a, b };
        setPagesA(a.numPages);
        setPagesB(b.numPages);
        const total = Math.max(a.numPages, b.numPages);
        const rows: PageDiff[] = [];
        for (let i = 1; i <= total; i++) {
          if (i > a.numPages) { rows.push({ page: i, score: 1, onlyB: true }); continue; }
          if (i > b.numPages) { rows.push({ page: i, score: 1, onlyA: true }); continue; }
          const [pa, pb] = await Promise.all([a.getPage(i), b.getPage(i)]);
          const [ca, cb] = await Promise.all([renderPageCanvas(pa, 420, 520), renderPageCanvas(pb, 420, 520)]);
          if (!alive) return;
          rows.push({ page: i, score: diffCanvases(ca, cb) });
        }
        if (alive) { setDiffs(rows); setReady(true); }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
      const { a, b } = docsRef.current;
      docsRef.current = { a: null, b: null };
      cacheRef.current = null;
      if (a) void (a as any).destroy?.();
      if (b) void (b as any).destroy?.();
    };
  }, [fileA, fileB]);

  useEffect(() => {
    if (!ready || !diffs.length) return;
    const row = diffs[pageIdx];
    const { a, b } = docsRef.current;
    if (!row || !a) return;
    let alive = true;
    (async () => {
      try {
        if (!cacheRef.current || cacheRef.current.page !== row.page) {
          const pa = row.page <= a.numPages ? await a.getPage(row.page) : null;
          const pb = b && row.page <= b.numPages ? await b.getPage(row.page) : null;
          const [ca, cb] = await Promise.all([
            pa ? renderPageCanvas(pa, 640, 820) : Promise.resolve(null),
            pb ? renderPageCanvas(pb, 640, 820) : Promise.resolve(null),
          ]);
          if (!alive) return;
          cacheRef.current = { page: row.page, a: ca, b: cb };
        }
        const cur = cacheRef.current;
        const canvas = viewRef.current;
        if (!canvas || !cur) return;
        const A = cur.a;
        const B = cur.b;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        if (mode === 'side') {
          const w = A ? A.width : 520;
          const h = Math.max(A ? A.height : 700, B ? B.height : 700);
          const extra = 12;
          canvas.width = w + (B ? B.width : 0) + (B ? extra : 0);
          canvas.height = h;
          ctx.fillStyle = '#e8e9ee';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (A) ctx.drawImage(A, 0, (h - A.height) / 2);
          if (B) ctx.drawImage(B, w + extra, (h - B.height) / 2);
        } else if (mode === 'overlay') {
          const { W, H } = commonSize(A, B, 600);
          canvas.width = W;
          canvas.height = H;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, W, H);
          if (A) containDraw(ctx, A, W, H);
          if (B) { ctx.globalAlpha = 0.5; containDraw(ctx, B, W, H); ctx.globalAlpha = 1; }
        } else if (mode === 'diff') {
          const { W, H } = commonSize(A, B, 600);
          canvas.width = W;
          canvas.height = H;
          const tmpA = document.createElement('canvas');
          tmpA.width = W; tmpA.height = H;
          const tmpB = document.createElement('canvas');
          tmpB.width = W; tmpB.height = H;
          const gA = tmpA.getContext('2d', { willReadFrequently: true });
          const gB = tmpB.getContext('2d', { willReadFrequently: true });
          if (!gA || !gB) return;
          gA.fillStyle = '#fff'; gA.fillRect(0, 0, W, H);
          gB.fillStyle = '#fff'; gB.fillRect(0, 0, W, H);
          if (A) containDraw(gA, A, W, H);
          if (B) containDraw(gB, B, W, H);
          const ia = gA.getImageData(0, 0, W, H);
          const ib = gB.getImageData(0, 0, W, H);
          const out = ctx.createImageData(W, H);
          for (let i = 0; i < ia.data.length; i += 4) {
            const d = Math.min(255, 3 * (Math.abs(ia.data[i] - ib.data[i]) + Math.abs(ia.data[i + 1] - ib.data[i + 1]) + Math.abs(ia.data[i + 2] - ib.data[i + 2])) / 3);
            const v = 255 - d;
            out.data[i] = v; out.data[i + 1] = v; out.data[i + 2] = v; out.data[i + 3] = 255;
          }
          ctx.putImageData(out, 0, 0);
        } else {
          const C = blinkOn ? A : B;
          const D = C ?? A ?? B;
          if (D) {
            canvas.width = D.width;
            canvas.height = D.height;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, D.width, D.height);
            ctx.drawImage(D, 0, 0);
          }
        }
      } catch { /* keep previous frame */ }
    })();
    return () => { alive = false; };
  }, [ready, diffs, pageIdx, mode, blinkOn]);

  useEffect(() => {
    if (mode !== 'blink' || !ready) { setBlinkOn(true); return; }
    const timer = window.setInterval(() => setBlinkOn((v) => !v), 650);
    return () => window.clearInterval(timer);
  }, [mode, ready]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-compare')!, locale);
  const row = diffs[pageIdx] ?? null;
  const maxScore = diffs.reduce((m, d) => Math.max(m, d.score), 0);
  const total = diffs.length;
  const modeLabels: { key: ViewMode; zh: string; en: string }[] = [
    { key: 'side', zh: '并排', en: 'Side by side' },
    { key: 'overlay', zh: '叠加', en: 'Overlay' },
    { key: 'diff', zh: '差异', en: 'Difference' },
    { key: 'blink', zh: '闪烁', en: 'Blink' },
  ];

  const swap = () => {
    if (!fileA || !fileB) return;
    const a = fileA;
    const b = fileB;
    tool.setFiles([b]);
    setFileB(a);
  };
  const exportView = () => {
    const canvas = viewRef.current;
    if (!canvas || !canvas.width || !row) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'compare-page-' + row.page + '-' + mode + '.png'); }, 'image/png');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!ready || !diffs.length} onClick={exportView}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : ready ? 'ok' : undefined}>
        {error ? error : loading ? c.running : ready ? total + ' ' + specText(locale, 'Pages') + ' · ' + uiText(locale, '最大变化 ', 'max change ') + (maxScore * 100).toFixed(1) + '%' : uiText(locale, '选择两个 PDF 开始对比', 'Choose two PDFs to compare')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel title={uiText(locale, '文件与每页变化', 'Files & page scores')} meta={fileA && fileB ? pagesA + ' vs ' + pagesB + ' ' + specText(locale, 'Pages') : undefined} tools={fileA || fileB ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setFileB(null); setDiffs([]); setReady(false); }}>
              <Icon name="trash" size={15} />
            </button>
          ) : undefined}>
            <div className={'ws-drop-body' + (fileA && fileB ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={fileA ? uiText(locale, '更换文件 A', 'Replace file A') : uiText(locale, '拖入第一个 PDF（A）', 'Drop the first PDF (A)')} hint={fileA ? fileA.name + ' · ' + formatBytes(fileA.size) : c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.setFiles([picked[0]]); cacheRef.current = null; } }} />
              <label className="btn ws-btn-full" style={{ cursor: 'pointer' }}>
                <Icon name="upload" size={14} />{fileB ? fileB.name + ' · ' + formatBytes(fileB.size) : uiText(locale, '选择第二个 PDF（B）', 'Choose the second PDF (B)')}
                <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFileB(f); cacheRef.current = null; } e.currentTarget.value = ''; }} />
              </label>
              {fileA && fileB && (
                <button className="btn ws-btn-full" type="button" onClick={swap}>
                  <Icon name="layers" size={14} />{uiText(locale, '交换 A / B', 'Swap A / B')}
                </button>
              )}
              {ready && diffs.length > 0 && (
                <div className="ws-filelist">
                  {diffs.map((d, i) => (
                    <button
                      key={d.page}
                      className="ws-file-row"
                      type="button"
                      onClick={() => setPageIdx(i)}
                      style={{ width: '100%', cursor: 'pointer', borderColor: i === pageIdx ? 'var(--accent)' : undefined, background: i === pageIdx ? 'var(--hover)' : undefined, font: 'inherit', textAlign: 'left' }}
                    >
                      <span className="ws-file-name">
                        <b className="ws-file-index">{d.page}</b>
                        {d.onlyA ? uiText(locale, '仅 A 有', 'Only in A') : d.onlyB ? uiText(locale, '仅 B 有', 'Only in B') : specText(locale, 'Pages') + ' ' + d.page}
                      </span>
                      <span className="ws-file-actions">
                        <span className="hint">{(d.score * 100).toFixed(1)}%</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          <WsPanel title={uiText(locale, '对比视图', 'Comparison')} meta={row ? specText(locale, 'Pages') + ' ' + row.page + (row.onlyA ? ' · A' : row.onlyB ? ' · B' : ' · ' + (row.score * 100).toFixed(1) + '%') : undefined}>
            <div className="ws-drop-body" style={{ alignItems: 'center', justifyContent: 'center' }}>
              {ready && row ? (
                <canvas ref={viewRef} title={title} style={{ display: 'block', maxWidth: '100%', height: 'auto', maxHeight: '62vh', margin: '0 auto', border: '1px solid var(--edge)', borderRadius: 8, background: '#fff' }} />
              ) : (
                <WsEmpty
                  icon="file-text"
                  title={loading ? c.running : c.emptyResultTitle}
                  body={error || uiText(locale, '左边选好两个 PDF 后，这里会显示并排、叠加、差异或闪烁视图。', 'Pick both PDFs on the left; side-by-side, overlay, difference or blink views appear here.')}
                />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '视图模式', 'View mode')}>
          <div className="ws-fields">
            <select className="ws-select" value={mode} onChange={(e) => setMode(e.target.value as ViewMode)}>
              {modeLabels.map((m) => <option key={m.key} value={m.key}>{uiText(locale, m.zh, m.en)}</option>)}
            </select>
          </div>
          <p className="ws-aside-hint">
            {mode === 'diff'
              ? uiText(locale, '差异越大越暗；图像为两页按比例对齐后的像素差。', 'Darker means a bigger difference; pages are scaled to the same box before comparing pixels.')
              : mode === 'blink'
                ? uiText(locale, '每 0.65 秒在 A 和 B 之间切换，便于发现细微移动。', 'Switches between A and B every 0.65 s to reveal small shifts.')
                : uiText(locale, '每页变化度 = 两页缩放对齐后的平均像素差。', 'Per-page score = mean pixel difference after scaling both pages to the same box.')}
          </p>
        </WsSection>
        <WsSection title={uiText(locale, '翻页', 'Page')}>
          <div className="tk-toolbar">
            <button className="ws-mini-btn" type="button" disabled={pageIdx <= 0} onClick={() => setPageIdx((p) => Math.max(0, p - 1))}>←</button>
            <span className="hint">{total ? (pageIdx + 1) + ' / ' + total : '— / —'}</span>
            <button className="ws-mini-btn" type="button" disabled={pageIdx >= total - 1} onClick={() => setPageIdx((p) => Math.min(Math.max(0, total - 1), p + 1))}>→</button>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!ready || !diffs.length} onClick={exportView}>
            <Icon name="download" size={14} />{uiText(locale, '导出当前视图 PNG', 'Export current view PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-compare</dd></div>
            <div><dt>{c.inputType}</dt><dd>2 × PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PNG + {uiText(locale, '每页变化度', 'page scores')}</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
