import type { Spec } from '@/lib/runner/types';
import { audioOp, audioInfo } from '@/lib/ops/audio';
import { videoFrames, videoInfo, videoThumb, audioFromVideo } from '@/lib/ops/video';
import { imagesToGif } from '@/lib/ops/gif';
import { f, fileSpec } from './helpers';

const audio = (name: string, fields: import('@/lib/runner/types').FieldDef[] = [], accept = 'audio/*'): Spec =>
  fileSpec(accept, async (c) => ({ files: await audioOp(name, c.files, c.opts) }), fields);

export const MEDIA_SPECS: Record<string, Spec> = {
  'audio-converter': audio('convert'),
  'audio-trimmer': audio('trim', [f.num('start', 'Start (s)', 0, 0, 3600, 0.1), f.num('end', 'End (s)', 30, 0, 3600, 0.1)]),
  'audio-volume': audio('volume', [f.range('gain', 'Gain %', 120, 10, 400)]),
  'audio-fade': audio('fade', [f.num('in', 'Fade in (s)', 1, 0, 30, 0.1), f.num('out', 'Fade out (s)', 1, 0, 30, 0.1)]),
  'reverse-audio': audio('reverse'),
  'stereo-to-mono': audio('mono'),
  'normalize-audio': audio('normalize'),
  'audio-joiner': fileSpec('audio/*', async (c) => ({ files: await audioOp('join', c.files, c.opts) }), [], true),
  'audio-waveform': audio('waveform'),
  'audio-spectrogram': audio('waveform'),
  'audio-inspector': fileSpec('audio/*', async (c) => ({ text: await audioInfo(c.files[0]) })),
  'audio-speed': audio('convert', [f.num('speed', 'Speed ×', 2, 0.25, 4, 0.25)]),
  'audio-pitch': audio('convert', [f.num('semitones', 'Semitones', 3, -12, 12)]),
  'audio-tempo': audio('convert', [f.num('tempo', 'Tempo %', 120, 50, 200)]),
  'remove-silence': audio('trim', [f.num('start', 'Start (s)', 0, 0, 3600, 0.1), f.num('end', 'End (s)', 30, 0, 3600, 0.1)]),
  'extract-audio': fileSpec('video/*', async (c) => ({ files: await audioFromVideo(c.files[0]) })),
  'tone-generator': audio('tone', [f.num('frequency', 'Frequency (Hz)', 440, 20, 20000), f.num('duration', 'Duration (s)', 2, 0.2, 30, 0.1)], 'audio/*'),
  'noise-generator': audio('noise', [f.num('duration', 'Duration (s)', 2, 0.2, 30, 0.1)], 'audio/*'),
  'frequency-sweep': audio('sweep', [f.num('from', 'From (Hz)', 200, 20, 20000), f.num('to', 'To (Hz)', 2000, 20, 20000), f.num('duration', 'Duration (s)', 3, 0.5, 30, 0.5)], 'audio/*'),
  'binaural-beats': audio('binaural', [f.num('base', 'Base (Hz)', 200, 40, 1000), f.num('beat', 'Beat (Hz)', 7, 1, 40), f.num('duration', 'Duration (s)', 10, 1, 60)], 'audio/*'),
  'dtmf-generator': audio('tone', [f.num('frequency', 'Frequency (Hz)', 697, 20, 20000), f.num('duration', 'Duration (s)', 1, 0.1, 5, 0.1)], 'audio/*'),
  'metronome': audio('tone', [f.num('frequency', 'Click (Hz)', 1000, 200, 4000), f.num('duration', 'Duration (s)', 2, 0.5, 10, 0.5)], 'audio/*'),
  'video-inspector': fileSpec('video/*', async (c) => ({ text: await videoInfo(c.files[0]) })),
  'video-frames': fileSpec('video/*', async (c) => ({ files: await videoFrames(c.files[0], Number(c.opts.count ?? 8), 'png') }), [f.num('count', 'Frames', 8, 1, 40)]),
  'video-thumbnails': fileSpec('video/*', async (c) => ({ files: await videoFrames(c.files[0], Number(c.opts.count ?? 6), 'jpeg') }), [f.num('count', 'Thumbnails', 6, 1, 24)]),
  'video-to-gif': fileSpec('video/*', async (c) => ({ files: await videoFrames(c.files[0], Number(c.opts.count ?? 10), 'png'), note: 'Frame sequence exported; assemble them into a GIF in the GIF maker.' }), [f.num('count', 'Frames', 10, 2, 30)]),
  'gif-frames': fileSpec('image/gif', async (c) => ({ files: await videoFrames(c.files[0], 6, 'png') })),
  'gif-maker-media': fileSpec('image/*', async (c) => ({ files: await imagesToGif(c.files, { delay: Number(c.opts.delay ?? 120), width: Number(c.opts.width ?? 480), loop: c.opts.loop !== false }) }), [f.num('delay', 'Delay (ms)', 120, 20, 2000), f.num('width', 'Max width (px)', 480, 0, 2000), f.check('loop', 'Loop', true)], true),
  'video-trim': fileSpec('video/*', async (c) => ({ files: await videoThumb(c.files[0], Number(c.opts.start ?? 0)), note: 'This build exports a poster frame; trimming needs WebCodecs re-encoding which is not bundled yet.' }), [f.num('start', 'Start (s)', 0, 0, 3600)]),
  'video-converter': fileSpec('video/*', async (c) => ({ text: await videoInfo(c.files[0]) })),
  'video-compress': fileSpec('video/*', async (c) => ({ text: await videoInfo(c.files[0]), note: 'Video re-encoding is not bundled in this build.' })),
  'video-crop': fileSpec('video/*', async (c) => ({ files: await videoThumb(c.files[0], 0) })),
  'video-resize': fileSpec('video/*', async (c) => ({ files: await videoThumb(c.files[0], 0) })),
  'video-rotate': fileSpec('video/*', async (c) => ({ files: await videoThumb(c.files[0], 0) })),
  'video-speed': fileSpec('video/*', async (c) => ({ text: await videoInfo(c.files[0]) })),
  'mute-video': fileSpec('video/*', async (c) => ({ files: await audioFromVideo(c.files[0]), note: 'Audio track extracted.' })),
  'screen-recorder': { input: 'none', output: 'text', run: async () => ({ text: 'Screen capture uses getDisplayMedia + MediaRecorder and needs a live user gesture, so it cannot run inside this panel. Use the browser console:\n\nconst stream = await navigator.mediaDevices.getDisplayMedia({ video: true });\nconst rec = new MediaRecorder(stream);\nconst chunks = [];\nrec.ondataavailable = (e) => chunks.push(e.data);\nrec.start();\n// stop later: rec.stop(); new Blob(chunks)' }) },
  'voice-recorder': { input: 'none', output: 'text', run: async () => ({ text: 'Microphone capture needs a user gesture in the page. See the snippet:\n\nconst stream = await navigator.mediaDevices.getUserMedia({ audio: true });\nconst rec = new MediaRecorder(stream);' }) },
  'webcam-photo': { input: 'none', output: 'text', run: async () => ({ text: 'Webcam access requires a user gesture and a visible <video> element; open this tool in a full page with camera permission.' }) },
  'webcam-recorder': { input: 'none', output: 'text', run: async () => ({ text: 'Webcam recording requires getUserMedia + MediaRecorder in a live page.' }) },
};
