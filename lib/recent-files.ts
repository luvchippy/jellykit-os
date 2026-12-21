/**
 * Recent files shown on the home page: name, kind, size and (for images) a
 * small thumbnail. Kept in localStorage only — files never leave the device.
 */
const KEY = 'jk-recent-files';
const MAX = 6;
export const FILES_EVENT = 'jk-recent-files';

export interface RecentFile {
  name: string;
  type: string;
  size: number;
  thumb?: string;
  at: number;
}

export function readRecentFiles(): RecentFile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentFile[]).filter((f) => f && typeof f.name === 'string') : [];
  } catch { return []; }
}

function write(files: RecentFile[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(files));
    window.dispatchEvent(new Event(FILES_EVENT));
  } catch { /* quota or private mode */ }
}

async function thumbOf(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/')) return undefined;
  try {
    const bitmap = await createImageBitmap(file);
    const size = 96;
    const canvas = document.createElement('canvas');
    const scale = Math.min(size / bitmap.width, size / bitmap.height);
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch { return undefined; }
}

export async function recordFiles(files: File[]) {
  if (typeof window === 'undefined' || files.length === 0) return;
  const current = readRecentFiles();
  const fresh: RecentFile[] = [];
  for (const file of files.slice(0, MAX)) {
    fresh.push({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, thumb: await thumbOf(file), at: Date.now() });
  }
  const merged = [...fresh, ...current.filter((c) => !fresh.some((f) => f.name === c.name))].slice(0, MAX);
  write(merged);
}

export function clearRecentFiles() { write([]); }
