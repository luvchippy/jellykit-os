import type { Spec } from '@/lib/runner/types';
import { socialImage } from '@/lib/ops/doc';
import { f, textSpec } from './helpers';

const social = (width: number, height: number): Spec => textSpec('Your headline', async (c) => ({ files: await socialImage(width, height, c.text, String(c.opts.subtitle ?? ''), String(c.opts.background ?? '#0b1f66'), String(c.opts.color ?? '#ffffff')) }), [f.text('subtitle', 'Subtitle', 'jellykit-os'), f.color('background', 'Background', '#0b1f66'), f.color('color', 'Text colour', '#ffffff')]);

export const SOCIAL_SPECS: Record<string, Spec> = {
  'og-image-maker': social(1200, 630),
  'social-image-maker': social(1200, 630),
  'social-image-resizer': social(1200, 630),
  'x-post-image': social(1600, 900),
  'x-header-image': social(1500, 500),
  'linkedin-post-image': social(1200, 627),
  'linkedin-banner-image': social(1584, 396),
  'youtube-thumbnail-image': social(1280, 720),
  'youtube-banner-image': social(2560, 1440),
  'instagram-post-image': social(1080, 1080),
  'instagram-story-image': social(1080, 1920),
  'profile-picture-maker': social(400, 400),
  'caption-formatter': textSpec('write a caption\nwith line breaks', (c) => ({ text: c.text.split('\n').map((l) => l.trim()).filter(Boolean).join('\n\n') })),
  'hashtag-formatter': textSpec('javascript, react js, Web Development', (c) => ({ text: c.text.split(/[,\n]+/).map((t) => '#' + t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')).filter((t) => t.length > 1).join(' ') })),
  'line-break-formatter': textSpec('one two three four five six', (c) => ({ text: c.text.split(/\s+/).reduce((lines: string[], word) => { const last = lines[lines.length - 1] ?? ''; if ((last + ' ' + word).trim().length > Number(c.opts.width ?? 20)) lines.push(word); else lines[lines.length - 1] = (last + ' ' + word).trim(); return lines; }, ['']).join('\n') }), [f.num('width', 'Wrap at', 20, 5, 80)]),
  'social-character-counter': textSpec('Hello world', (c) => ({ text: ['X: ' + c.text.length + ' / 280', 'LinkedIn: ' + c.text.length + ' / 3000', 'Instagram: ' + c.text.length + ' / 2200', 'YouTube title: ' + c.text.length + ' / 100', 'TikTok: ' + c.text.length + ' / 2200'].join('\n') })),
  'thread-splitter': textSpec('A long post that should be split into a thread with each part under the limit.', (c) => { const limit = Number(c.opts.limit ?? 280); const words = c.text.split(/\s+/); const parts: string[] = []; let current = ''; for (const word of words) { if ((current + ' ' + word).trim().length > limit - 8) { parts.push(current.trim()); current = word; } else current += ' ' + word; } if (current.trim()) parts.push(current.trim()); return { text: parts.map((p, i) => (i + 1) + '/' + parts.length + ' ' + p).join('\n\n') }; }, [f.num('limit', 'Limit', 280, 100, 500)]),
};
