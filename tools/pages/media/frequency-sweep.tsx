'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function drawSweep(canvas: HTMLCanvasElement | null, from: number, to: number) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const padL = 58;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const lo = Math.log(Math.min(from, to));
  const hi = Math.log(Math.max(from, to));
  const span = Math.max(0.0001, hi - lo);
  const yFor = (f: number) => padT + (1 - (Math.log(f) - lo) / span) * (h - padT - padB);
  const ink = getComputedStyle(canvas).getPropertyValue('--ink-3').trim() || '#8b93a7';
  g.strokeStyle = 'rgba(128,128,128,0.22)';
  g.lineWidth = 1;
  g.fillStyle = ink;
  g.font = '11px ui-monospace, monospace';
  const ticks = [Math.min(from, to), Math.max(from, to)];
  for (const f of ticks) {
    const y = yFor(f);
    g.beginPath(); g.moveTo(padL, y); g.lineTo(w - padR, y); g.stroke();
    g.fillText(Math.round(f) + ' Hz', 6, y + 4);
  }
  g.strokeStyle = '#3554f5';
  g.lineWidth = 2.5;
  g.beginPath();
  for (let x = padL; x <= w - padR; x += 2) {
    const t = (x - padL) / (w - padL - padR);
    const f = from + (to - from) * t;
    const y = yFor(f);
    if (x === padL) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  g.fillStyle = ink;
  g.fillText('0s', padL, h - 8);
  g.fillText('t', w - padR - 8, h - 8);
}

/** Frequency Sweep: T5 form with an exponential frequency-over-time curve and WAV player. */
export default function FrequencySweepPage({ locale }: PageProps) {
  const tool = useTool('frequency-sweep', { auto: false });
  const c = wsCopy(locale);
  const [outUrl, setOutUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outFile = tool.result?.files?.[0];
  const from = Number(tool.opts.from ?? 200);
  const to = Number(tool.opts.to ?? 2000);
  const duration = Number(tool.opts.duration ?? 3);

  useEffect(() => {
    if (!tool.spec) return;
    const timer = window.setTimeout(() => { void tool.run(); }, 160);
    return () => window.clearTimeout(timer);
  }, [tool.spec, tool.opts]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  useEffect(() => {
    drawSweep(canvasRef.current, from, to);
  }, [from, to, tool.spec]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('frequency-sweep')!, locale);
  const err = tool.error || (tool.result?.tone === 'error' ? tool.result.text : '');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFile ? 'ok' : undefined}>
        {err ? err : outFile ? `${from} Hz → ${to} Hz · ${duration}s · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.localStatus}
      </ToolStatus>
      <Center>
        <Card title={title} meta={uiText(locale, '线性扫频', 'Linear sweep')}>
          <FieldGrid cols={3}>
            <FieldControl tool={tool} locale={locale} name="from" />
            <FieldControl tool={tool} locale={locale} name="to" />
            <FieldControl tool={tool} locale={locale} name="duration" />
          </FieldGrid>
          <div style={{ padding: '0 16px 16px' }}>
            <p className="tk-note">{uiText(locale, '频率从起始值均匀滑向终止值，用来检查音箱、耳机或听力范围。播放时请先调低音量。', 'The frequency glides evenly from start to end, useful for testing speakers, headphones or hearing range. Turn the volume down before playing.')}</p>
          </div>
        </Card>
        <Card title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : undefined}>
          <div className="tk-frame-canvas" style={{ alignItems: 'stretch', gap: 14 }}>
            <canvas ref={canvasRef} width={900} height={200} style={{ width: '100%', height: 200, display: 'block', borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--edge)' }} />
            {outUrl && <audio controls src={outUrl} style={{ width: '100%' }} />}
            <div className="tk-result-grid">
              <div className="tk-result-tile"><span>{uiText(locale, '起始频率', 'Start')}</span><strong className="mono">{from} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '终止频率', 'End')}</span><strong className="mono">{to} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong className="mono">{duration} s</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '采样率', 'Sample rate')}</span><strong className="mono">44.1 kHz</strong></div>
            </div>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
              <Icon name="download" size={14} />{uiText(locale, '下载扫频 WAV', 'Download sweep WAV')}
            </button>
          </div>
        </Card>
      </Center>
    </>
  );
}
