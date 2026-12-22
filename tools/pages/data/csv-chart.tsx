'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { parseCsv } from '@/lib/ops/csv';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsSection } from '@/components/Workspace';
import { Card, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type ChartType = 'bar' | 'line' | 'histogram' | 'scatter' | 'pie';

const PALETTE = ['#3554f5', '#e8590c', '#0ca678', '#ae3ec9', '#f08c00', '#1098ad', '#d6336c', '#5c7cfa'];
const isNum = (value: string) => value.trim() !== '' && Number.isFinite(Number(value));
const truncate = (value: string, max: number) => (value.length > max ? value.slice(0, max - 1) + '…' : value);
const fmtNum = (value: number) => (Math.abs(value) >= 1000 ? value.toFixed(0) : Number.isInteger(value) ? String(value) : value.toFixed(2));

function emptyMessage(ctx: CanvasRenderingContext2D, text: string) {
  ctx.fillStyle = '#57606a';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 380, 210);
}

function drawAxes(ctx: CanvasRenderingContext2D, W: number, H: number, min: number, max: number, ticks = 5) {
  const left = 58;
  const right = 18;
  const top = 24;
  const bottom = 62;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  ctx.strokeStyle = '#d0d7de';
  ctx.fillStyle = '#57606a';
  ctx.lineWidth = 1;
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'right';
  for (let i = 0; i <= ticks; i += 1) {
    const value = max - ((max - min) * i) / ticks;
    const y = top + (plotH * i) / ticks;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + plotW, y);
    ctx.stroke();
    ctx.fillText(fmtNum(value), left - 8, y + 4);
  }
  ctx.strokeStyle = '#8c959f';
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, top + plotH);
  ctx.lineTo(left + plotW, top + plotH);
  ctx.stroke();
  return { left, top, plotW, plotH };
}

function drawXLabels(ctx: CanvasRenderingContext2D, labels: string[], xs: number[], baseY: number) {
  ctx.fillStyle = '#57606a';
  ctx.font = '11px sans-serif';
  const rotate = labels.length > 6;
  labels.forEach((label, i) => {
    ctx.save();
    ctx.translate(xs[i], baseY);
    if (rotate) {
      ctx.rotate(-0.55);
      ctx.textAlign = 'right';
    } else {
      ctx.textAlign = 'center';
    }
    ctx.fillText(truncate(label, 12), 0, 0);
    ctx.restore();
  });
}

function drawChart(canvas: HTMLCanvasElement, table: string[][], type: ChartType, valueCol: string, labelCol: string, emptyText: string, otherLabel: string) {
  const W = 760;
  const H = 420;
  const dpr = 2;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  const header = table[0] ?? [];
  const body = table.slice(1);
  const vi = header.indexOf(valueCol);
  const li = header.indexOf(labelCol);
  if (vi < 0 || body.length === 0) { emptyMessage(ctx, emptyText); return; }

  if (type === 'histogram') {
    const values = body.map((row) => (row[vi] ?? '').trim()).filter(isNum).map(Number);
    if (!values.length) { emptyMessage(ctx, emptyText); return; }
    let minV = Math.min(...values);
    let maxV = Math.max(...values);
    if (minV === maxV) { minV -= 1; maxV += 1; }
    const bins = 10;
    const step = (maxV - minV) / bins;
    const counts = Array.from({ length: bins }, () => 0);
    for (const value of values) {
      const index = Math.min(bins - 1, Math.max(0, Math.floor((value - minV) / step)));
      counts[index] += 1;
    }
    const maxCount = Math.max(1, ...counts);
    const { left, top, plotW, plotH } = drawAxes(ctx, W, H, 0, maxCount, 4);
    const bw = plotW / bins;
    const xs: number[] = [];
    const labels: string[] = [];
    counts.forEach((count, i) => {
      const x = left + i * bw;
      const h = (count / maxCount) * plotH;
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fillRect(x + bw * 0.12, top + plotH - h, bw * 0.76, h);
      xs.push(x + bw / 2);
      labels.push(`${fmtNum(minV + i * step)}–${fmtNum(minV + (i + 1) * step)}`);
    });
    drawXLabels(ctx, labels, xs, top + plotH + 16);
    return;
  }

  if (type === 'scatter') {
    let xi = li;
    if (xi < 0 || xi === vi || !body.some((row) => isNum(row[xi] ?? ''))) {
      xi = header.findIndex((_, i) => i !== vi && body.some((row) => isNum(row[i] ?? '')));
    }
    if (xi < 0) { emptyMessage(ctx, emptyText); return; }
    const points = body
      .map((row) => ({ x: Number(row[xi]), y: Number(row[vi]), lx: row[xi] ?? '', ly: row[vi] ?? '' }))
      .filter((point) => isNum(point.lx) && isNum(point.ly));
    if (!points.length) { emptyMessage(ctx, emptyText); return; }
    let xmin = Math.min(...points.map((p) => p.x));
    let xmax = Math.max(...points.map((p) => p.x));
    let ymin = Math.min(...points.map((p) => p.y));
    let ymax = Math.max(...points.map((p) => p.y));
    if (xmin === xmax) { xmin -= 1; xmax += 1; }
    if (ymin === ymax) { ymin -= 1; ymax += 1; }
    const left = 64;
    const right = 20;
    const top = 24;
    const bottom = 48;
    const plotW = W - left - right;
    const plotH = H - top - bottom;
    ctx.strokeStyle = '#d0d7de';
    ctx.fillStyle = '#57606a';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i += 1) {
      const value = ymax - ((ymax - ymin) * i) / 4;
      const y = top + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + plotW, y);
      ctx.stroke();
      ctx.fillText(fmtNum(value), left - 8, y + 4);
    }
    ctx.strokeStyle = '#8c959f';
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, top + plotH);
      ctx.lineTo(left + plotW, top + plotH);
    ctx.stroke();
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i += 1) {
      const value = xmin + ((xmax - xmin) * i) / 4;
      const x = left + (plotW * i) / 4;
      ctx.fillText(fmtNum(value), x, top + plotH + 18);
    }
    ctx.fillStyle = '#57606a';
    ctx.fillText(truncate(header[xi] ?? '', 22), left + plotW / 2, H - 8);
    ctx.save();
    ctx.translate(16, top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(truncate(header[vi] ?? '', 22), 0, 0);
    ctx.restore();
    ctx.fillStyle = '#3554f5';
    for (const point of points.slice(0, 400)) {
      const px = left + ((point.x - xmin) / (xmax - xmin)) * plotW;
      const py = top + ((ymax - point.y) / (ymax - ymin)) * plotH;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  let items = body
    .map((row, i) => ({ label: (li >= 0 ? row[li] : '') || String(i + 1), value: Number((row[vi] ?? '').trim()) }))
    .filter((item) => Number.isFinite(item.value));
  if (!items.length) { emptyMessage(ctx, emptyText); return; }

  if (type === 'pie') {
    if (items.length > 12) {
      const rest = items.slice(12).reduce((sum, item) => sum + Math.max(0, item.value), 0);
      items = [...items.slice(0, 12), { label: otherLabel, value: rest }];
    }
    const positive = items.filter((item) => item.value > 0);
    const total = positive.reduce((sum, item) => sum + item.value, 0);
    if (!positive.length || total <= 0) { emptyMessage(ctx, emptyText); return; }
    const cx = 250;
    const cy = 210;
    const radius = 150;
    let angle = -Math.PI / 2;
    positive.forEach((item, i) => {
      const slice = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      angle += slice;
    });
    ctx.textAlign = 'left';
    ctx.font = '12px sans-serif';
    positive.forEach((item, i) => {
      const y = 56 + i * 26;
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fillRect(450, y - 10, 12, 12);
      ctx.fillStyle = '#24292f';
      const pct = ((item.value / total) * 100).toFixed(1) + '%';
      ctx.fillText(`${truncate(item.label, 18)}  ${pct}`, 470, y);
    });
    return;
  }

  items = items.slice(0, 30);
  const values = items.map((item) => item.value);
  let minV = Math.min(0, ...values);
  let maxV = Math.max(0, ...values);
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const { left, top, plotW, plotH } = drawAxes(ctx, W, H, minV, maxV, 5);
  const yOf = (value: number) => top + ((maxV - value) / (maxV - minV)) * plotH;
  const zeroY = yOf(0);
  const xs = items.map((_, i) => (items.length === 1 ? left + plotW / 2 : left + (plotW * i) / (items.length - 1)));
  if (type === 'bar') {
    const slot = plotW / items.length;
    const bw = Math.min(46, slot * 0.68);
    items.forEach((item, i) => {
      const cx = left + slot * (i + 0.5);
      const y = yOf(item.value);
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fillRect(cx - bw / 2, Math.min(zeroY, y), bw, Math.abs(y - zeroY));
    });
    drawXLabels(ctx, items.map((item) => item.label), items.map((_, i) => left + slot * (i + 0.5)), top + plotH + 16);
    return;
  }
  ctx.strokeStyle = '#3554f5';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  items.forEach((item, i) => {
    const x = xs[i];
    const y = yOf(item.value);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  items.forEach((item, i) => {
    const x = xs[i];
    const y = yOf(item.value);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#3554f5';
    ctx.fill();
  });
  drawXLabels(ctx, items.map((item) => item.label), xs, top + plotH + 16);
}

/** CSV Charts: canvas chart preview (bar / line / histogram / scatter / pie) with settings in the rail (T6). */
export default function CsvChartPage({ locale }: PageProps) {
  const tool = useTool('csv-chart');
  const c = wsCopy(locale);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [labelCol, setLabelCol] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const table = useMemo(() => parseCsv(tool.text), [tool.text]);
  const header = useMemo(() => table[0] ?? [], [table]);
  const body = useMemo(() => table.slice(1), [table]);
  const numericCols = useMemo(() => header.filter((_, i) => {
    const values = body.map((row) => (row[i] ?? '').trim()).filter(Boolean);
    return values.length > 0 && values.every(isNum);
  }), [header, body]);
  const requested = String(tool.opts.column ?? '');
  const effectiveValueCol = numericCols.includes(requested) ? requested : numericCols[0] ?? '';
  const effectiveLabel = header.includes(labelCol) ? labelCol : header[0] ?? '';
  const out = tool.result?.text ?? '';
  const emptyText = uiText(locale, '没有可绘制的数值数据', 'No numeric data to chart');
  const otherLabel = uiText(locale, '其他', 'Other');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawChart(canvas, table, chartType, effectiveValueCol, effectiveLabel, emptyText, otherLabel);
  }, [table, chartType, effectiveValueCol, effectiveLabel, emptyText, otherLabel]);

  useEffect(() => {
    if (!tool.spec || !numericCols.length) return;
    if (requested !== effectiveValueCol) tool.setOpt('column', effectiveValueCol);
  }, [tool.spec, numericCols.length, requested, effectiveValueCol]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-chart')!, locale);
  const chartLabel = (type: ChartType) => {
    if (type === 'bar') return uiText(locale, '柱状图', 'Bar');
    if (type === 'line') return uiText(locale, '折线图', 'Line');
    if (type === 'histogram') return uiText(locale, '直方图', 'Histogram');
    if (type === 'scatter') return uiText(locale, '散点图', 'Scatter');
    return uiText(locale, '饼图', 'Pie');
  };
  const canChart = numericCols.length > 0 && body.length > 0 && Boolean(out) && !tool.error;
  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'chart.png'); }, 'image/png');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : canChart ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${chartLabel(chartType)} · ${body.length} ${specText(locale, 'Rows')} · ${numericCols.length} ${uiText(locale, '个数值列', 'numeric columns')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main" style={{ display: 'block', overflow: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 980, margin: '0 auto' }}>
          <Card
            title={title}
            meta={effectiveValueCol ? `${effectiveValueCol}${chartType === 'histogram' ? '' : ' / ' + (effectiveLabel || '—')}` : undefined}
            tools={(
              <button className="ws-mini-btn" type="button" disabled={!canChart} onClick={downloadPng}>
                <Icon name="download" size={13} />{uiText(locale, '下载 PNG', 'Download PNG')}
              </button>
            )}
          >
            <div className="tk-frame-canvas" style={{ minHeight: 360 }}>
              <canvas ref={canvasRef} className="tk-canvas" aria-label={title} />
            </div>
          </Card>
          <Card title={c.result}>
            {out ? <pre className="tk-pre">{out}</pre> : <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultBody}</div>}
          </Card>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '图表类型', 'Chart type')}>
          <div className="ws-seg ws-seg--wrap" role="radiogroup" aria-label={uiText(locale, '图表类型', 'Chart type')}>
            {(['bar', 'line', 'histogram', 'scatter', 'pie'] as const).map((type) => (
              <button key={type} type="button" role="radio" aria-checked={chartType === type} className="ws-seg-btn" data-on={chartType === type} onClick={() => setChartType(type)}>{chartLabel(type)}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '数据列', 'Data columns')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Numeric column')}</span>
              <select className="ws-select" value={effectiveValueCol} onChange={(e) => tool.setOpt('column', e.target.value)}>
                {numericCols.length === 0 && <option value="">{uiText(locale, '没有数值列', 'No numeric column')}</option>}
                {numericCols.map((col, i) => <option key={i} value={col}>{col}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '标签列', 'Label column')}</span>
              <select className="ws-select" value={effectiveLabel} onChange={(e) => setLabelCol(e.target.value)}>
                {header.length === 0 && <option value="">—</option>}
                {header.map((col, i) => <option key={i} value={col}>{col || `${specText(locale, 'Column')} ${i + 1}`}</option>)}
              </select>
            </label>
          </div>
          {chartType === 'scatter' && <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '散点图用标签列（或第一个数值列）作为 X 轴', 'Scatter uses the label column (or first numeric column) as X')}</p>}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-chart')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
