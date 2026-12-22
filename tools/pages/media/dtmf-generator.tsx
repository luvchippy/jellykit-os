'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ROW: Record<string, number> = { '1': 697, '2': 697, '3': 697, '4': 770, '5': 770, '6': 770, '7': 852, '8': 852, '9': 852, '*': 941, '0': 941, '#': 941 };
const COL: Record<string, number> = { '1': 1209, '2': 1336, '3': 1477, '4': 1209, '5': 1336, '6': 1477, '7': 1209, '8': 1336, '9': 1477, '*': 1209, '0': 1336, '#': 1477 };
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const dataSize = samples.length * 2;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([out], { type: 'audio/wav' });
}

function buildDtmf(sequence: string, toneSec: number, gapSec: number, sampleRate = 44100): Float32Array {
  const sr = sampleRate;
  const toneLen = Math.max(1, Math.round(toneSec * sr));
  const gapLen = Math.max(0, Math.round(gapSec * sr));
  const out = new Float32Array(sequence.length * (toneLen + gapLen));
  let pos = 0;
  const fade = Math.max(1, Math.round(sr * 0.004));
  for (const key of sequence) {
    const rf = ROW[key];
    const cf = COL[key];
    for (let i = 0; i < toneLen; i++) {
      const t = i / sr;
      const env = Math.min(1, i / fade, (toneLen - i) / fade);
      out[pos + i] = (Math.sin(2 * Math.PI * rf * t) + Math.sin(2 * Math.PI * cf * t)) * 0.22 * env;
    }
    pos += toneLen + gapLen;
  }
  return out;
}

/** DTMF Tone Generator: real telephone keypad tones from a digit sequence (the spec only produced one fixed sine). */
export default function DtmfGeneratorPage({ locale }: PageProps) {
  const tool = useTool('dtmf-generator', { auto: false });
  const c = wsCopy(locale);
  const [digits, setDigits] = useState('1234567890');
  const [toneSec, setToneSec] = useState(0.12);
  const [gapSec, setGapSec] = useState(0.04);
  const [out, setOut] = useState<{ blob: Blob; url: string; duration: number; keys: string[] } | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    let url = '';
    const timer = window.setTimeout(() => {
      const keys = [...digits].filter((ch) => ch in ROW);
      if (!keys.length) {
        setErr(uiText(locale, '请输入至少一个数字、* 或 #。', 'Enter at least one digit, * or #.'));
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
        return;
      }
      setErr('');
      const samples = buildDtmf(keys.join(''), Math.max(0.03, toneSec), Math.max(0, gapSec));
      const blob = encodeMonoWav(samples, 44100);
      url = URL.createObjectURL(blob);
      if (!alive) { URL.revokeObjectURL(url); return; }
      setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url, duration: samples.length / 44100, keys }; });
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [tool.spec, digits, toneSec, gapSec, locale]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('dtmf-generator')!, locale);
  const active = new Set([...digits]);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, 'dtmf.wav'); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : out ? `${out.keys.length} ${uiText(locale, '个按键', 'keys')} · ${out.duration.toFixed(2)}s · ${formatBytes(out.blob.size)}` : c.running}
      </ToolStatus>
      <Center>
        <Card title={title} meta={uiText(locale, '电话拨号音', 'Telephone keypad tones')}>
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '号码 / 按键序列', 'Number / key sequence')}</span>
              <input className="ws-input mono" value={digits} placeholder="1234567890" onChange={(e) => setDigits(e.target.value)} />
              <small>{uiText(locale, '支持 0–9、*、#；其他字符会被忽略', 'Supports 0–9, * and #; other characters are ignored')}</small>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '按键时长 (秒)', 'Tone length (s)')}</span>
              <input className="ws-input" type="number" min={0.03} max={2} step={0.01} value={toneSec} onChange={(e) => setToneSec(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '间隔 (秒)', 'Gap (s)')}</span>
              <input className="ws-input" type="number" min={0} max={1} step={0.01} value={gapSec} onChange={(e) => setGapSec(Number(e.target.value))} />
            </label>
            <div className="ws-field">
              <span className="ws-field-label">{uiText(locale, '拨号键盘', 'Keypad')}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, maxWidth: 190 }}>
                {KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDigits((v) => v + key)}
                    style={{ height: 36, borderRadius: 9, border: '1.5px solid var(--edge-strong)', fontFamily: 'var(--font-mono)', fontWeight: 800, cursor: 'pointer', background: active.has(key) ? 'var(--accent)' : 'var(--surface)', color: active.has(key) ? '#fff' : 'var(--ink)' }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div style={{ padding: '0 16px 16px' }}>
            <p className="tk-note">{uiText(locale, '每个按键由行频和列频两个正弦波叠加而成（ITU-T Q.23 标准），可用来测试电话系统或生成拨号音。', 'Each key mixes one row tone and one column tone (ITU-T Q.23) for testing phone systems or generating dial tones.')}</p>
          </div>
        </Card>
        <Card title={c.result} meta={out ? `${out.keys.length} ${uiText(locale, '个按键', 'keys')}` : undefined}>
          <div className="tk-frame-canvas" style={{ alignItems: 'stretch', gap: 14 }}>
            {out ? (
              <>
                <audio controls src={out.url} style={{ width: '100%' }} />
                <div className="tk-result-grid">
                  <div className="tk-result-tile"><span>{uiText(locale, '按键序列', 'Sequence')}</span><strong className="mono">{out.keys.join('')}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, '总时长', 'Total length')}</span><strong className="mono">{out.duration.toFixed(2)} s</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, '按键数', 'Keys')}</span><strong className="mono">{out.keys.length}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong className="mono">{formatBytes(out.blob.size)}</strong></div>
                </div>
                <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(out.blob, 'dtmf.wav')}>
                  <Icon name="download" size={14} />{uiText(locale, '下载 DTMF WAV', 'Download DTMF WAV')}
                </button>
              </>
            ) : (
              <p className="tk-note">{err || c.running}</p>
            )}
          </div>
        </Card>
      </Center>
    </>
  );
}
