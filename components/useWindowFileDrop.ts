import { useEffect, useRef, useState } from 'react';

export interface DroppedFile {
  file: File;
  /** Relative path (folders keep their directory prefix). */
  path: string;
}

interface FileSystemEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (cb: (file: File) => void, err?: (e: unknown) => void) => void;
  createReader?: () => {
    readEntries: (cb: (entries: FileSystemEntryLike[]) => void, err?: (e: unknown) => void) => void;
  };
}

function entryFile(entry: FileSystemEntryLike): Promise<File> {
  return new Promise((resolve, reject) => {
    if (!entry.file) { reject(new Error('not a file')); return; }
    entry.file(resolve, reject);
  });
}

function readAllEntries(reader: { readEntries: (cb: (entries: FileSystemEntryLike[]) => void, err?: (e: unknown) => void) => void }): Promise<FileSystemEntryLike[]> {
  return new Promise((resolve, reject) => {
    const all: FileSystemEntryLike[] = [];
    const next = () => reader.readEntries((batch) => {
      if (batch.length === 0) { resolve(all); return; }
      all.push(...batch);
      next();
    }, reject);
    next();
  });
}

async function walkEntry(entry: FileSystemEntryLike, prefix: string): Promise<DroppedFile[]> {
  if (entry.isFile) {
    const file = await entryFile(entry);
    return [{ file, path: prefix + file.name }];
  }
  if (entry.isDirectory) {
    const reader = entry.createReader?.();
    if (!reader) return [];
    const children = await readAllEntries(reader);
    const out: DroppedFile[] = [];
    for (const child of children) out.push(...await walkEntry(child, prefix + entry.name + '/'));
    return out;
  }
  return [];
}

/**
 * Reads files and folders from a drop event. Folder recursion uses the
 * FileSystem Entry API where available; plain file drops fall back to
 * DataTransfer.files.
 */
export async function collectDroppedFiles(dataTransfer: DataTransfer | null): Promise<DroppedFile[]> {
  if (!dataTransfer) return [];
  const entries: FileSystemEntryLike[] = [];
  for (const item of Array.from(dataTransfer.items ?? [])) {
    if (item.kind !== 'file') continue;
    const getAsEntry = (item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntryLike | null }).webkitGetAsEntry;
    const entry = typeof getAsEntry === 'function' ? getAsEntry.call(item) : null;
    if (entry) entries.push(entry);
  }
  if (entries.length > 0) {
    const out: DroppedFile[] = [];
    for (const entry of entries) out.push(...await walkEntry(entry, ''));
    if (out.length > 0) return out;
  }
  return Array.from(dataTransfer.files ?? []).map((file) => ({
    file,
    path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
  }));
}

/**
 * Whole-window drag & drop. Returns true while files are hovering over the
 * page so the caller can render a drop overlay.
 */
export function useWindowFileDrop(onDrop: (files: DroppedFile[]) => void, enabled = true): boolean {
  const [dragging, setDragging] = useState(false);
  const callbackRef = useRef(onDrop);
  callbackRef.current = onDrop;

  useEffect(() => {
    if (!enabled) { setDragging(false); return; }
    let depth = 0;
    const isFileDrag = (event: DragEvent) => {
      const types = event.dataTransfer?.types;
      return !types || Array.from(types).includes('Files');
    };
    const onEnter = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      depth += 1;
      setDragging(true);
    };
    const onOver = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onLeave = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onDropEvent = (event: DragEvent) => {
      event.preventDefault();
      depth = 0;
      setDragging(false);
      void collectDroppedFiles(event.dataTransfer).then((files) => {
        if (files.length > 0) callbackRef.current(files);
      }).catch(() => undefined);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDropEvent);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDropEvent);
    };
  }, [enabled]);

  return dragging;
}
