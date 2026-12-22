'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsSwitch } from '@/components/Workspace';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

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

function buildClickTrack(bpm: number, beatsPerBar: number, accent: boolean, clickHz: number, seconds: number, sampleRate = 44100): { samples: Float32Array; beats: number } {
  const sr = sampleRate;
  const total = Math.max(1, Math.ceil(seconds * sr));
  const samples = new Float32Array(total);
  const interval = 60 / bpm;
  const clickLen = Math.round(sr * 0.045);
  let beats = 0;
  for (let t = 0; t < seconds - 0.001; t += interval) {
    const start = Math.round(t * sr);
    if (start >= total) break;
    const isAccent = accent && beats % beatsPerBar === 0;
    const freq = isAccent ? clickHz * 1.5 : clickHz;
    const amp = isAccent ? 0.85 : 0.55;
    for (let j = 0; j < clickLen && start + j < total; j++) {
      const env = Math.exp(-j / (0.008 * sr));
      samples[start + j] += Math.sin((2 * Math.PI * freq * j) / sr) * env * amp;
    }
    beats++;
  }
  return { samples, beats };
}

function getAudioContext(): AudioContext {
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new AC();
}

function scheduleClick(ctx: AudioContext, time: number, freq: number, gainValue: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(gainValue, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.06);
}

/** Metronome: live Web Audio scheduler with accents plus an exportable click-track WAV. */
export default function MetronomePage({ locale }: PageProps) {
  const tool = useTool('metronome', { auto: false });
  const c = wsCopy(locale);
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [accent, setAccent] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [track, setTrack] = useState<{ blob: Blob; url: string; beats: number; seconds: number } | null>(null);
  const acRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const nextTimeRef = useRef(0);
  const beatCountRef = useRef(0);
  const playingRef = useRef(false);
  const clickHz = Number(tool.opts.frequency ?? 1000);
  const seconds = Number(tool.opts.duration ?? 2);
  const settingsRef = useRef({ bpm, beatsPerBar, accent, clickHz });
  settingsRef.current = { bpm, beatsPerBar, accent, clickHz };

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    let url = '';
    const timer = window.setTimeout(() => {
      const { samples, beats } = buildClickTrack(Math.max(30, Math.min(260, bpm)), Math.max(1, beatsPerBar), accent, clickHz, Math.max(0.5, seconds));
      const blob = encodeMonoWav(samples, 44100);
      url = URL.createObjectURL(blob);
      if (!alive) { URL.revokeObjectURL(url); return; }
      setTrack((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url, beats, seconds }; });
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [tool.spec, bpm, beatsPerBar, accent, clickHz, seconds]);

  const stop = () => {
    playingRef.current = false;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    setPlaying(false);
    setBeat(-1);
  };

  const start = async () => {
    if (playingRef.current) return;
    try {
      let ac = acRef.current;
      if (!ac) { ac = getAudioContext(); acRef.current = ac; }
      await ac.resume();
      playingRef.current = true;
      setPlaying(true);
      beatCountRef.current = 0;
      nextTimeRef.current = ac.currentTime + 0.06;
      const tick = () => {
        const ctx = acRef.current;
        if (!ctx || !playingRef.current) return;
        const s = settingsRef.current;
        while (nextTimeRef.current < ctx.currentTime + 0.12) {
          const idx = beatCountRef.current;
          const isAccent = s.accent && idx % Math.max(1, s.beatsPerBar) === 0;
          scheduleClick(ctx, nextTimeRef.current, isAccent ? s.clickHz * 1.5 : s.clickHz, isAccent ? 0.9 : 0.5);
          const delay = Math.max(0, (nextTimeRef.current - ctx.currentTime) * 1000);
          const beatNo = idx % Math.max(1, s.beatsPerBar);
          window.setTimeout(() => { if (playingRef.current) setBeat(beatNo); }, delay);
          nextTimeRef.current += 60 / s.bpm;
          beatCountRef.current = idx + 1;
        }
      };
      tick();
      timerRef.current = window.setInterval(tick, 25);
    } catch (e) {
      stop();
    }
  };

  useEffect(() => () => {
    playingRef.current = false;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (acRef.current) { void acRef.current.close(); acRef.current = null; }
  }, []);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('metronome')!, locale);
  const err = tool.error || (tool.result?.tone === 'error' ? tool.result.text : '');
  const safeBeats = Math.max(1, Math.min(12, beatsPerBar));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" onClick={() => { if (playingRef.current) stop(); else void start(); }}>
          <Icon name={playing ? 'close' : 'play'} size={14} />{playing ? uiText(locale, '停止', 'Stop') : uiText(locale, '开始', 'Start')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!track} onClick={() => { if (track) downloadBlob(track.blob, 'metronome-' + bpm + 'bpm.wav'); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : playing || track ? 'ok' : undefined}>
        {err ? err : playing ? `${uiText(locale, '正在播放', 'Playing')} · ${bpm} BPM · ${beatsPerBar}/4` : track ? `${bpm} BPM · ${beatsPerBar}/4 · ${track.beats} ${uiText(locale, '拍', 'beats')} · ${track.seconds}s` : c.running}
      </ToolStatus>
      <Center>
        <Card title={title} meta={uiText(locale, '30–260 BPM', '30–260 BPM')}>
          <FieldGrid cols={2}>
            <label className="ws-field">
              <span className="ws-field-label">BPM<b>{bpm}</b></span>
              <input className="ws-range" type="range" min={30} max={260} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
              <input className="ws-input" type="number" min={30} max={260} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '每小节拍数', 'Beats per bar')}</span>
              <select className="ws-select" value={beatsPerBar} onChange={(e) => setBeatsPerBar(Number(e.target.value))}>
                {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n}/4</option>)}
              </select>
            </label>
            <FieldControl tool={tool} locale={locale} name="frequency" />
            <FieldControl tool={tool} locale={locale} name="duration" />
            <div style={{ gridColumn: '1 / -1' }}>
              <WsSwitch checked={accent} onChange={setAccent} label={uiText(locale, '重音', 'Accent')} hint={uiText(locale, '每小节第一拍用更高的音高和更大的音量', 'The first beat of each bar uses a higher pitch and louder click')} />
            </div>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={track ? `${track.beats} ${uiText(locale, '拍', 'beats')}` : undefined}>
          <div className="tk-frame-canvas" style={{ alignItems: 'stretch', gap: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div className="tk-time" style={{ padding: '8px 0 2px' }}>{bpm}</div>
              <div className="tk-quiet" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em' }}>BPM</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              {Array.from({ length: safeBeats }, (_, i) => (
                <span
                  key={i}
                  style={{ width: 18, height: 18, borderRadius: '50%', border: '1.5px solid var(--edge-strong)', background: beat === i ? (i === 0 && accent ? '#e07a5f' : 'var(--accent)') : 'var(--surface-2)', transform: beat === i ? 'scale(1.15)' : 'none', transition: 'transform .08s ease, background .08s ease' }}
                />
              ))}
            </div>
            <div className="tk-actions-row" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" type="button" onClick={() => { if (playingRef.current) stop(); else void start(); }}>
                <Icon name={playing ? 'close' : 'play'} size={14} />{playing ? uiText(locale, '停止', 'Stop') : uiText(locale, '开始节拍器', 'Start metronome')}
              </button>
              <button className="btn" type="button" disabled={!track} onClick={() => { if (track) downloadBlob(track.blob, 'metronome-' + bpm + 'bpm.wav'); }}>
                <Icon name="download" size={14} />{uiText(locale, '下载节拍音轨', 'Download click track')}
              </button>
            </div>
            {track && <audio controls src={track.url} style={{ width: '100%' }} />}
            <div className="tk-result-grid">
              <div className="tk-result-tile"><span>{uiText(locale, '速度', 'Tempo')}</span><strong className="mono">{bpm} BPM</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '拍号', 'Meter')}</span><strong className="mono">{beatsPerBar}/4</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '点击音高', 'Click pitch')}</span><strong className="mono">{clickHz} Hz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '音轨时长', 'Track length')}</span><strong className="mono">{seconds} s</strong></div>
            </div>
            {track && <p className="tk-note" style={{ textAlign: 'center' }}>{formatBytes(track.blob.size)} WAV · {uiText(locale, '实时播放使用 Web Audio 调度，音轨按当前设置生成。', 'Live playback is scheduled with Web Audio; the track is rendered from the current settings.')}</p>}
          </div>
        </Card>
      </Center>
    </>
  );
}
