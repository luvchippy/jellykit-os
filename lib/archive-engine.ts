import type { SevenZipModule } from '7z-wasm';

/**
 * Browser archive engine built on 7-Zip WASM (7z-wasm).
 *
 * Creating supports ZIP, 7Z, TAR, TAR.GZ and GZ. Extracting is handled by
 * 7-Zip's own format detection, so ZIP, 7Z, TAR, TAR.GZ / TGZ, GZ, BZ2, XZ,
 * RAR (extraction only), CAB, ISO and WIM all work without server uploads.
 * Everything runs inside the browser; the WASM binary is served from
 * /vendor/7z/7zz.wasm (copied by scripts/copy-vendor.mjs).
 */
export type ArchiveCreateFormat = 'zip' | '7z' | 'tar' | 'tar.gz' | 'gz';

export interface ArchiveFormatInfo {
  id: ArchiveCreateFormat;
  label: string;
  ext: string;
  mime: string;
  /** Short hint shown under the format picker. */
  note: { zh: string; en: string };
}

export const ARCHIVE_FORMATS: ArchiveFormatInfo[] = [
  { id: 'zip', label: 'ZIP', ext: 'zip', mime: 'application/zip', note: { zh: '兼容性最好，Windows / macOS 直接解压', en: 'Most compatible, opens on Windows and macOS' } },
  { id: '7z', label: '7Z', ext: '7z', mime: 'application/x-7z-compressed', note: { zh: '压缩率最高，需要 7-Zip 或本工具解压', en: 'Best compression; needs 7-Zip or this tool to extract' } },
  { id: 'tar', label: 'TAR', ext: 'tar', mime: 'application/x-tar', note: { zh: '仅打包不压缩，适合备份与 Linux 使用', en: 'Packs files without compression, common on Linux' } },
  { id: 'tar.gz', label: 'TAR.GZ', ext: 'tar.gz', mime: 'application/gzip', note: { zh: 'TAR 打包后再 GZIP 压缩，Linux 常用', en: 'TAR archive compressed with GZIP, common on Linux' } },
  { id: 'gz', label: 'GZ', ext: 'gz', mime: 'application/gzip', note: { zh: '单文件 GZIP；选择多个文件时自动改用 TAR.GZ', en: 'Single-file GZIP; multiple files automatically switch to TAR.GZ' } },
];

export interface ArchiveSourceFile {
  /** Relative path inside the archive, using forward slashes. */
  path: string;
  data: Uint8Array;
}

export interface ArchiveEntry {
  /** Relative path inside the archive. */
  path: string;
  /** File name without directories. */
  name: string;
  size: number;
  data: Uint8Array;
}

export interface ExtractedArchive {
  /** Human-readable detected format, when known. */
  format: string;
  entries: ArchiveEntry[];
  totalSize: number;
}

export interface CreatedArchive {
  /** Actual format used (gz with several files falls back to tar.gz). */
  format: ArchiveCreateFormat;
  bytes: Uint8Array;
  mime: string;
  ext: string;
}

const ARCHIVE_EXTENSIONS = [
  'zip', '7z', 'rar', 'tar', 'tar.gz', 'tgz', 'gz', 'tar.bz2', 'tbz2', 'bz2', 'tar.xz', 'txz', 'xz',
  'cab', 'iso', 'wim', 'jar', 'apk', 'epub', 'docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp', 'war', 'ear',
  'cbz', 'cbr', 'z', 'lzma', 'zst',
];

/** Returns the lower-case archive extension (longest match), or ''. */
export function archiveExtensionOf(name: string): string {
  const lower = name.toLowerCase();
  for (const ext of [...ARCHIVE_EXTENSIONS].sort((a, b) => b.length - a.length)) {
    if (lower.endsWith('.' + ext)) return ext;
  }
  return '';
}

export function isSupportedArchiveName(name: string): boolean {
  return archiveExtensionOf(name) !== '';
}

let enginePromise: Promise<SevenZipModule> | null = null;
let engineLogs: string[] = [];

function cleanLogText(text: string): string {
  return text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/[\b\r]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function getEngine(): Promise<SevenZipModule> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const [{ default: SevenZip }, wasmBinary] = await Promise.all([
        import('7z-wasm'),
        fetch('/vendor/7z/7zz.wasm').then((res) => {
          if (!res.ok) throw new Error('无法加载压缩引擎（' + res.status + '），请刷新页面重试');
          return res.arrayBuffer();
        }),
      ]);
      return SevenZip({
        wasmBinary,
        print: (line: string) => { engineLogs.push(line); },
        printErr: (line: string) => { engineLogs.push(line); },
      });
    })().catch((error) => {
      enginePromise = null;
      throw error;
    });
  }
  return enginePromise;
}

/** 7z-wasm shares one Emscripten FS, so operations are serialised. */
let queue: Promise<unknown> = Promise.resolve();
function withEngine<T>(task: (engine: SevenZipModule) => Promise<T> | T): Promise<T> {
  const run = queue.then(async () => {
    const engine = await getEngine();
    engineLogs = [];
    return task(engine);
  });
  queue = run.catch(() => undefined);
  return run;
}

let workCounter = 0;

function ensureDir(fs: SevenZipModule['FS'], dir: string) {
  const parts = dir.split('/').filter(Boolean);
  let current = '';
  for (const part of parts) {
    current += '/' + part;
    try {
      fs.mkdir(current);
    } catch {
      // Already exists — verify it is a directory and rethrow anything else.
      const stat = fs.stat(current);
      if (!fs.isDir(stat.mode)) throw new Error('无法创建临时目录：' + current);
    }
  }
}

function removeTree(fs: SevenZipModule['FS'], path: string) {
  let stat: { mode: number } | null = null;
  try { stat = fs.stat(path); } catch { return; }
  if (!stat) return;
  if (fs.isDir(stat.mode)) {
    for (const name of fs.readdir(path)) {
      if (name === '.' || name === '..') continue;
      removeTree(fs, path + '/' + name);
    }
    try { fs.rmdir(path); } catch { /* best effort */ }
  } else {
    try { fs.unlink(path); } catch { /* best effort */ }
  }
}

/** Normalises a path so it stays inside the archive root and cannot escape the FS. */
export function sanitizeArchivePath(raw: string, fallback = 'file'): string {
  const parts = raw.replace(/\\/g, '/').split('/').filter((part) => part && part !== '.' && part !== '..');
  const cleaned = parts.join('/').replace(/^[A-Za-z]:/, '').replace(/^\/+/, '');
  return cleaned || fallback;
}

function uniquePath(path: string, taken: Set<string>): string {
  if (!taken.has(path)) return path;
  const slash = path.lastIndexOf('/');
  const dir = slash >= 0 ? path.slice(0, slash + 1) : '';
  const base = path.slice(slash + 1);
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : '';
  let i = 1;
  let next = `${dir}${stem} (${i})${ext}`;
  while (taken.has(next)) { i += 1; next = `${dir}${stem} (${i})${ext}`; }
  return next;
}

function readLogsError(fallback: string): string {
  const text = cleanLogText(engineLogs.join(' '));
  const errorIndex = text.search(/ERROR|E_FAIL|Unsupported|Cannot|Can not|Wrong password|Data Error/i);
  if (errorIndex >= 0) return text.slice(errorIndex, errorIndex + 180);
  return text ? fallback + '：' + text.slice(-180) : fallback;
}

function run7z(engine: SevenZipModule, args: string[]): void {
  engineLogs = [];
  engine.callMain(args);
}

function readFilesRecursive(fs: SevenZipModule['FS'], root: string, prefix = ''): ArchiveEntry[] {
  const out: ArchiveEntry[] = [];
  for (const name of fs.readdir(root)) {
    if (name === '.' || name === '..') continue;
    const full = root + '/' + name;
    const rel = prefix ? prefix + '/' + name : name;
    const stat = fs.stat(full);
    if (fs.isDir(stat.mode)) {
      out.push(...readFilesRecursive(fs, full, rel));
    } else {
      // readFile returns a view into the Emscripten heap; copy it so the data
      // stays valid after the working directory is cleaned up.
      const view = fs.readFile(full);
      const data = new Uint8Array(view.byteLength);
      data.set(view);
      out.push({ path: rel, name, size: data.byteLength, data });
    }
  }
  return out;
}

function detectFormatLabel(fileName: string): string {
  const ext = archiveExtensionOf(fileName);
  const map: Record<string, string> = {
    zip: 'ZIP', '7z': '7Z', rar: 'RAR', tar: 'TAR', 'tar.gz': 'TAR.GZ', tgz: 'TAR.GZ', gz: 'GZIP',
    'tar.bz2': 'TAR.BZ2', tbz2: 'TAR.BZ2', bz2: 'BZIP2', 'tar.xz': 'TAR.XZ', txz: 'TAR.XZ', xz: 'XZ',
    cab: 'CAB', iso: 'ISO', wim: 'WIM', jar: 'JAR', apk: 'APK', epub: 'EPUB', docx: 'DOCX (ZIP)',
    xlsx: 'XLSX (ZIP)', pptx: 'PPTX (ZIP)', z: 'Z', lzma: 'LZMA',
  };
  return map[ext] ?? (ext ? ext.toUpperCase() : 'AUTO');
}

/** Creates an archive from in-memory files. Returns the encoded bytes. */
export function createArchive(
  format: ArchiveCreateFormat,
  files: ArchiveSourceFile[],
  level = 6,
): Promise<CreatedArchive> {
  if (files.length === 0) return Promise.reject(new Error('请先添加要压缩的文件'));
  const safeLevel = Math.max(0, Math.min(9, Math.round(level)));
  return withEngine((engine) => {
    const { FS } = engine;
    const work = `/jk-create-${++workCounter}`;
    try {
      ensureDir(FS, work);
      const inputDir = work + '/in';
      ensureDir(FS, inputDir);
      const taken = new Set<string>();
      const relPaths: string[] = [];
      for (const file of files) {
        let path = sanitizeArchivePath(file.path);
        path = uniquePath(path, taken);
        taken.add(path);
        const full = inputDir + '/' + path;
        const lastSlash = full.lastIndexOf('/');
        if (lastSlash > inputDir.length) ensureDir(FS, full.slice(0, lastSlash));
        // Copy data into a fresh buffer so Emscripten never holds caller memory.
        const copy = new Uint8Array(file.data.byteLength);
        copy.set(file.data);
        FS.writeFile(full, copy);
        relPaths.push(path);
      }
      FS.chdir(inputDir);

      let actualFormat: ArchiveCreateFormat = format;
      let outName: string;
      let mime: string;
      let ext: string;
      const mx = '-mx=' + safeLevel;

      if (format === 'zip') {
        outName = 'out.zip'; mime = 'application/zip'; ext = 'zip';
        run7z(engine, ['a', '-tzip', mx, outName, ...relPaths]);
      } else if (format === '7z') {
        outName = 'out.7z'; mime = 'application/x-7z-compressed'; ext = '7z';
        run7z(engine, ['a', '-t7z', mx, outName, ...relPaths]);
      } else if (format === 'tar') {
        outName = 'out.tar'; mime = 'application/x-tar'; ext = 'tar';
        run7z(engine, ['a', '-ttar', outName, ...relPaths]);
      } else if (format === 'gz' && relPaths.length === 1) {
        outName = 'out.gz'; mime = 'application/gzip'; ext = 'gz';
        run7z(engine, ['a', '-tgzip', mx, outName, relPaths[0]]);
      } else {
        // TAR.GZ, or GZ with more than one file (gzip itself holds one stream).
        actualFormat = 'tar.gz';
        outName = 'out.tar.gz'; mime = 'application/gzip'; ext = 'tar.gz';
        run7z(engine, ['a', '-ttar', 'stage.tar', ...relPaths]);
        run7z(engine, ['a', '-tgzip', mx, outName, 'stage.tar']);
      }

      const outPath = inputDir + '/' + outName;
      let view: Uint8Array;
      try {
        view = FS.readFile(outPath);
      } catch {
        throw new Error(readLogsError('创建压缩包失败'));
      }
      if (!view || view.byteLength === 0) throw new Error(readLogsError('创建压缩包失败（输出为空）'));
      const bytes = new Uint8Array(view.byteLength);
      bytes.set(view);
      return { format: actualFormat, bytes, mime, ext };
    } finally {
      try { FS.chdir('/'); } catch { /* ignore */ }
      removeTree(FS, work);
    }
  });
}

/** Extracts every file from an archive in memory. */
export function extractArchive(fileName: string, archiveBytes: Uint8Array): Promise<ExtractedArchive> {
  if (archiveBytes.byteLength === 0) return Promise.reject(new Error('压缩包是空文件'));
  return withEngine((engine) => {
    const { FS } = engine;
    const work = `/jk-extract-${++workCounter}`;
    try {
      ensureDir(FS, work);
      const inputDir = work + '/in';
      const outDir = work + '/out';
      ensureDir(FS, inputDir);
      ensureDir(FS, outDir);
      const ext = archiveExtensionOf(fileName);
      const safeName = sanitizeArchivePath(fileName, 'archive' + (ext ? '.' + ext : '.bin'));
      const inputPath = inputDir + '/' + safeName;
      const copy = new Uint8Array(archiveBytes.byteLength);
      copy.set(archiveBytes);
      FS.writeFile(inputPath, copy);
      FS.chdir(inputDir);

      run7z(engine, ['x', '-y', '-p', '-o' + outDir, safeName]);
      let entries = readFilesRecursive(FS, outDir);
      if (entries.length === 0) throw new Error(readLogsError('解压失败：文件不是受支持的压缩格式，或已加密'));

      // 7-Zip treats .tar.gz as gzip with a tar inside: extract the inner tar too.
      const lower = fileName.toLowerCase();
      const nestedTar = entries.length === 1 && /\.tar$/i.test(entries[0].path) &&
        (lower.endsWith('.tar.gz') || lower.endsWith('.tgz') || lower.endsWith('.tar.bz2') || lower.endsWith('.tbz2') || lower.endsWith('.tar.xz') || lower.endsWith('.txz'));
      if (nestedTar) {
        const inner = entries[0];
        const outDir2 = work + '/out2';
        ensureDir(FS, outDir2);
        const innerName = 'inner.tar';
        FS.writeFile(inputDir + '/' + innerName, inner.data);
        run7z(engine, ['x', '-y', '-p', '-o' + outDir2, innerName]);
        const nested = readFilesRecursive(FS, outDir2);
        if (nested.length > 0) entries = nested;
      }

      let totalSize = 0;
      for (const entry of entries) totalSize += entry.size;
      entries.sort((a, b) => a.path.localeCompare(b.path));
      return { format: detectFormatLabel(fileName), entries, totalSize };
    } finally {
      try { FS.chdir('/'); } catch { /* ignore */ }
      removeTree(FS, work);
    }
  });
}
