import type { OutFile } from '@/lib/runner/types';

let sharedContext: AudioContext | null = null;
const ctx = (): AudioContext => {
  if (!sharedContext) sharedContext = new AudioContext();
  return sharedContext;
};

export async function decode(file: File): Promise<AudioBuffer> {
  const buffer = await file.arrayBuffer();
  return ctx().decodeAudioData(buffer.slice(0));
}

export function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const frames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const writeString = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);
  const channelData = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, channelData[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

export async function renderOffline(buffer: AudioBuffer, seconds: number, process: (offline: OfflineAudioContext, source: AudioBufferSourceNode) => void): Promise<AudioBuffer> {
  const offline = new OfflineAudioContext(buffer.numberOfChannels, Math.max(1, Math.ceil(seconds * buffer.sampleRate)), buffer.sampleRate);
  const source = offline.createBufferSource();
  source.buffer = buffer;
  process(offline, source);
  return offline.startRendering();
}

export async function audioOp(op: string, files: File[], opts: Record<string, string | number | boolean>): Promise<OutFile[]> {
  const num = (k: string, d = 0) => (Number.isFinite(Number(opts[k])) ? Number(opts[k]) : d);
  const name = (files[0]?.name ?? 'audio').replace(/\.[^.]+$/, '');

  if (op === 'tone') {
    const seconds = Math.max(0.2, num('duration', 2));
    const freq = Math.max(20, num('frequency', 440));
    const buffer = ctx().createBuffer(1, Math.ceil(seconds * 44100), 44100);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.sin((2 * Math.PI * freq * i) / 44100) * 0.3;
    return [{ name: 'tone-' + freq + 'hz.wav', blob: encodeWav(buffer) }];
  }
  if (op === 'noise') {
    const seconds = Math.max(0.2, num('duration', 2));
    const buffer = ctx().createBuffer(1, Math.ceil(seconds * 44100), 44100);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.2;
    return [{ name: 'noise.wav', blob: encodeWav(buffer) }];
  }
  if (op === 'sweep') {
    const seconds = Math.max(0.5, num('duration', 3));
    const from = num('from', 200);
    const to = num('to', 2000);
    const buffer = ctx().createBuffer(1, Math.ceil(seconds * 44100), 44100);
    const data = buffer.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      const freq = from + (to - from) * t;
      phase += (2 * Math.PI * freq) / 44100;
      data[i] = Math.sin(phase) * 0.25;
    }
    return [{ name: 'sweep.wav', blob: encodeWav(buffer) }];
  }
  if (op === 'binaural') {
    const seconds = Math.max(1, num('duration', 10));
    const base = num('base', 200);
    const beat = num('beat', 7);
    const buffer = ctx().createBuffer(2, Math.ceil(seconds * 44100), 44100);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      const freq = base + (c === 0 ? -beat / 2 : beat / 2);
      for (let i = 0; i < data.length; i++) data[i] = Math.sin((2 * Math.PI * freq * i) / 44100) * 0.25;
    }
    return [{ name: 'binaural-' + beat + 'hz.wav', blob: encodeWav(buffer) }];
  }

  if (op === 'join') {
    const buffers = await Promise.all(files.map(decode));
    const rate = buffers[0].sampleRate;
    const channels = Math.max(...buffers.map((b) => b.numberOfChannels));
    const total = buffers.reduce((s, b) => s + b.length, 0);
    const merged = ctx().createBuffer(channels, total, rate);
    let offset = 0;
    for (const buffer of buffers) {
      for (let c = 0; c < channels; c++) {
        merged.getChannelData(c).set(buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1)), offset);
      }
      offset += buffer.length;
    }
    return [{ name: 'joined.wav', blob: encodeWav(merged) }];
  }

  const buffer = await decode(files[0]);

  if (op === 'convert') return [{ name: name + '.wav', blob: encodeWav(buffer) }];
  if (op === 'trim') {
    const start = Math.max(0, num('start', 0));
    const end = Math.min(buffer.duration, num('end', buffer.duration));
    const offline = new OfflineAudioContext(buffer.numberOfChannels, Math.ceil((end - start) * buffer.sampleRate), buffer.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.start(0, start, end - start);
    return [{ name: name + '-trim.wav', blob: encodeWav(await offline.startRendering()) }];
  }
  if (op === 'volume') {
    const gainValue = num('gain', 120) / 100;
    const out = await renderOffline(buffer, buffer.duration, (offline, source) => {
      const gain = offline.createGain();
      gain.gain.value = gainValue;
      source.connect(gain).connect(offline.destination);
      source.start();
    });
    return [{ name: name + '-volume.wav', blob: encodeWav(out) }];
  }
  if (op === 'fade') {
    const fadeIn = num('in', 1);
    const fadeOut = num('out', 1);
    const out = await renderOffline(buffer, buffer.duration, (offline, source) => {
      const gain = offline.createGain();
      const duration = buffer.duration;
      gain.gain.setValueAtTime(0, 0);
      gain.gain.linearRampToValueAtTime(1, Math.min(fadeIn, duration));
      gain.gain.setValueAtTime(1, Math.max(0, duration - fadeOut));
      gain.gain.linearRampToValueAtTime(0, duration);
      source.connect(gain).connect(offline.destination);
      source.start();
    });
    return [{ name: name + '-fade.wav', blob: encodeWav(out) }];
  }
  if (op === 'reverse') {
    const out = ctx().createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c++) out.getChannelData(c).set(buffer.getChannelData(c).slice().reverse());
    return [{ name: name + '-reversed.wav', blob: encodeWav(out) }];
  }
  if (op === 'mono' || op === 'normalize') {
    const out = ctx().createBuffer(op === 'mono' ? 1 : buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    if (op === 'mono') {
      const data = out.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) {
        let sum = 0;
        for (let c = 0; c < buffer.numberOfChannels; c++) sum += buffer.getChannelData(c)[i];
        data[i] = sum / buffer.numberOfChannels;
      }
    } else {
      let peak = 0;
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
      }
      const gainValue = peak > 0 ? 0.98 / peak : 1;
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const src = buffer.getChannelData(c);
        const dst = out.getChannelData(c);
        for (let i = 0; i < src.length; i++) dst[i] = Math.max(-1, Math.min(1, src[i] * gainValue));
      }
    }
    return [{ name: name + '-' + op + '.wav', blob: encodeWav(out) }];
  }
  if (op === 'waveform') {
    const width = 1200;
    const height = 320;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#0b1f66';
    c.fillRect(0, 0, width, height);
    c.strokeStyle = '#8ea2ff';
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / width));
    for (let x = 0; x < width; x++) {
      let min = 1;
      let max = -1;
      for (let i = 0; i < step; i++) {
        const v = data[x * step + i] ?? 0;
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
      c.beginPath();
      c.moveTo(x, (1 + min) * (height / 2));
      c.lineTo(x, (1 + max) * (height / 2));
      c.stroke();
    }
    return [{ name: name + '-waveform.png', blob: await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png')) }];
  }
  return [];
}

export async function audioInfo(file: File): Promise<string> {
  const buffer = await decode(file);
  return ['file: ' + file.name, 'duration: ' + buffer.duration.toFixed(2) + 's', 'sample rate: ' + buffer.sampleRate + ' Hz', 'channels: ' + buffer.numberOfChannels, 'frames: ' + buffer.length].join('\n');
}
