import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import type { OutFile } from '@/lib/runner/types';

export async function zipFiles(files: File[], name = 'archive.zip'): Promise<OutFile[]> {
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    entries[file.name] = new Uint8Array(await file.arrayBuffer());
  }
  const zipped = zipSync(entries, { level: 6 });
  return [{ name, blob: new Blob([zipped as unknown as BlobPart], { type: 'application/zip' }) }];
}

export async function unzipFile(file: File): Promise<Record<string, Uint8Array>> {
  return unzipSync(new Uint8Array(await file.arrayBuffer()));
}

export async function zipTree(file: File): Promise<string> {
  const tree = await unzipFile(file);
  return Object.entries(tree).map(([path, bytes]) => (bytes.length ? bytes.length.toString().padStart(9) : '    <dir>').toString() + '  ' + path).join('\n');
}

export async function unzipAll(file: File): Promise<OutFile[]> {
  const tree = await unzipFile(file);
  return Object.entries(tree).filter(([, bytes]) => bytes.length).map(([path, bytes]) => ({ name: path.split('/').pop() ?? path, blob: new Blob([bytes as unknown as BlobPart]) }));
}

export function zipFromText(files: { name: string; text: string }[]): Blob {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = strToU8(f.text);
  return new Blob([zipSync(entries) as unknown as BlobPart], { type: 'application/zip' });
}

export const readTextEntry = (bytes: Uint8Array): string => strFromU8(bytes);
