import type { OutFile } from '@/lib/runner/types';

const loadVideo = (file: File): Promise<{ video: HTMLVideoElement; url: string }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
    video.onloadedmetadata = () => resolve({ video, url });
    video.onerror = () => reject(new Error('Cannot read this video'));
  });

const seek = (video: HTMLVideoElement, time: number): Promise<void> =>
  new Promise((resolve) => {
    video.currentTime = Math.min(Math.max(0, time), Math.max(0, video.duration - 0.05));
    video.onseeked = () => resolve();
  });

export async function videoInfo(file: File): Promise<string> {
  const { video, url } = await loadVideo(file);
  const info = ['file: ' + file.name, 'duration: ' + video.duration.toFixed(2) + 's', 'size: ' + video.videoWidth + ' × ' + video.videoHeight, 'aspect: ' + (video.videoWidth / video.videoHeight).toFixed(3)].join('\n');
  URL.revokeObjectURL(url);
  return info;
}

export async function videoFrames(file: File, count: number, format: 'png' | 'jpeg'): Promise<OutFile[]> {
  const { video, url } = await loadVideo(file);
  const total = Math.max(1, Math.min(60, count));
  const out: OutFile[] = [];
  for (let i = 0; i < total; i++) {
    await seek(video, (video.duration / total) * i + 0.05);
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/' + format, 0.9));
    out.push({ name: 'frame-' + String(i + 1).padStart(3, '0') + '.' + format, blob });
  }
  URL.revokeObjectURL(url);
  return out;
}

export async function videoThumb(file: File, atSeconds: number): Promise<OutFile[]> {
  const { video, url } = await loadVideo(file);
  await seek(video, atSeconds);
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d')!.drawImage(video, 0, 0);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
  URL.revokeObjectURL(url);
  return [{ name: 'thumbnail.png', blob }];
}

export async function audioFromVideo(file: File): Promise<OutFile[]> {
  const buffer = await file.arrayBuffer();
  const audioContext = new AudioContext();
  const decoded = await audioContext.decodeAudioData(buffer.slice(0));
  const channels = decoded.numberOfChannels;
  const frames = decoded.length;
  const out = new ArrayBuffer(44 + frames * channels * 2);
  const view = new DataView(out);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + frames * channels * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, decoded.sampleRate, true); view.setUint32(28, decoded.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, frames * channels * 2, true);
  let offset = 44;
  const data = Array.from({ length: channels }, (_, c) => decoded.getChannelData(c));
  for (let i = 0; i < frames; i++) for (let c = 0; c < channels; c++) {
    const s = Math.max(-1, Math.min(1, data[c][i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return [{ name: file.name.replace(/\.[^.]+$/, '') + '.wav', blob: new Blob([out], { type: 'audio/wav' }) }];
}
