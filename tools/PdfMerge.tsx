'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

export function PdfMerge({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; size: number; pages: number } | null>(null);
  const [error, setError] = useState('');

  const merge = async () => {
    setBusy(true); setError('');
    try {
      const out = await PDFDocument.create();
      let pages = 0;
      for (const file of files) {
        const doc = await PDFDocument.load(await file.arrayBuffer());
        const copied = await out.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => { out.addPage(p); pages++; });
      }
      const bytes = await out.save();
      setResult({ url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })), size: bytes.length, pages });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <DropZone accept="application/pdf" multiple label={zh ? '拖入 PDF 文件' : 'Drop PDF files'} hint={zh ? '按选择顺序合并' : 'Merged in the order you pick them'} onFiles={(f) => { setFiles((prev) => [...prev, ...f]); setResult(null); }} />

      {files[0] && <PdfPreview file={files[0]} />}

      {files.length > 0 && (
        <div style={{ display: 'grid', gap: 6 }}>
          {files.map((f, i) => (
            <div className="row card-flat" key={f.name + i} style={{ padding: '8px 10px', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13 }}>{i + 1}. {f.name}</span>
              <span className="row" style={{ gap: 8 }}>
                <span className="hint">{formatBytes(f.size)}</span>
                <button className="btn" type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))}>{zh ? '移除' : 'Remove'}</button>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="row">
        <button className="btn btn-primary" type="button" disabled={files.length < 2 || busy} onClick={merge}>
          {busy ? (zh ? '合并中…' : 'Merging…') : (zh ? '合并 PDF' : 'Merge PDFs')}
        </button>
        {files.length < 2 && (
          <span className="hint">
            {files.length === 0
              ? (zh ? '先在上面的框里选 2 个以上 PDF，按钮才会亮' : 'Pick 2 or more PDFs above and this button lights up')
              : (zh ? '再选 1 个 PDF 就能合并（当前 1 个）' : 'Add one more PDF to merge (1 of 2)')}
          </span>
        )}
        {result && (
          <>
            <span className="hint">{result.pages} {zh ? '页' : 'pages'} · {formatBytes(result.size)}</span>
            <button className="btn" type="button" onClick={() => { const a = document.createElement('a'); a.href = result.url; a.download = 'merged.pdf'; a.click(); }}>
              {zh ? '下载' : 'Download'}
            </button>
          </>
        )}
      </div>
      {error && <div className="notice" data-tone="error">{error}</div>}
    </div>
  );
}
