'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function drawBeats(canvas: HTMLCanvasElement | null, base: number, beat: number) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const left = base - beat / 2;
  const right = base + beat / 2;
  const span = 0.03;
  const rowH = h / 2;
  g.strokeStyle = 'rgba(128,128,128,0.25)';
  g.lineWidth = 1;
  for (const y of [rowH / 2, rowH + rowH / 2]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }
  const draw = (freq: number, color: string, y0: number, label: string) => {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const t = (x / w) * span;
      const y = y0 + rowH / 2 - Math.sin(2 * Math.PI * freq * t) * (rowH * 0.34);
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = color;
    g.font = '600 13px ui-monospace, monospace';
    g.fillText(label, 10, y0 + 18);
  };
  draw(left, '#3554f5', 0, 'L ' + left.toFixed(1) + ' Hz');
  draw(right, '#e07a5f', rowH, 'R ' + right.toFixed(1) + ' Hz');
}

/** Binaural Beats: T5 parameter form with stereo tone preview, wave diagram and WAV download. */
export default function BinauralBeatsPage({ locale }: PageProps) {
  const tool = useTool('binaural-beats', { auto: false });
  const c = wsCopy(locale);
  const [outUrl, setOutUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outFile = tool.result?.files?.[0];
  const baseHz = Number(tool.opts.base ?? 200);
  const beatHz = Number(tool.opts.beat ?? 7);
  const duration = Number(tool.opts.duration ?? 10);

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
    drawBeats(canvasRef.current, baseHz, beatHz);
  }, [baseHz, beatHz, tool.spec]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('binaural-beats')!, locale);
  const err = tool.error || (tool.result?.tone === 'error' ? tool.result.text : '');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFile ? 'ok' : undefined}>
        {err ? err : outFile ? `L ${(baseHz - beatHz / 2).toFixed(1)} Hz · R ${(baseHz + beatHz / 2).toFixed(1)} Hz · ${duration}s · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.localStatus}
      </ToolStatus>
      <Center>
        <Card title={title} meta={uiText(locale, '双声道 · 需耳机', 'Stereo · headphones')}>
          <FieldGrid cols={3}>
            <FieldControl tool={tool} locale={locale} name="base" />
            <FieldControl tool={tool} locale={locale} name="beat" />
            <FieldControl tool={tool} locale={locale} name="duration" />
          </FieldGrid>
          <div style={{ padding: '0 16px 16px' }}>
            <p className="tk-note">{uiText(locale, '左右耳分别播放略有差异的频率，大脑会把差值感知成节拍；建议佩戴耳机。', 'Each ear hears a slightly different frequency and the brain perceives the difference as a beat. Headphones recommended.')}</p>
          </div>
        </Card>
        <Card title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : undefined}>
          <div className="tk-frame-canvas" style={{ alignItems: 'stretch', gap: 14 }}>
            <canvas ref={canvasRef} width={900} height={180} style={{ width: '100%', height: 180, display: 'block', borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--edge)' }} />
            {outUrl && <audio controls src={outUrl} style={{ width: '100%' }} />}
            <div className="tk-result-grid">
              <div className="tk-result-tile"><span>{uiText(locale, '左耳', 'Left ear')}</span><strong className="mono">{(baseHz - beatHz / 2).toFixed(1)} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '右耳', 'Right ear')}</span><strong className="mono">{(baseHz + beatHz / 2).toFixed(1)} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '拍频', 'Beat')}</span><strong className="mono">{beatHz} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong className="mono">{duration} s</strong></div>
            </div>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
              <Icon name="download" size={14} />{uiText(locale, '下载双声道 WAV', 'Download stereo WAV')}
            </button>
          </div>
        </Card>
      </Center>
    </>
  );
}

