'use client';

import { useEffect, useRef, useState } from 'react';

/** Renders the first page of a PDF with the self-hosted PDF.js worker. */
export function PdfPreview({ file }: { file: File }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<{ pages: number; error?: boolean }>({ pages: 0 });

  useEffect(() => {
    let cancelled = false;
    setState({ pages: 0 });
    (async () => {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjs.getDocument({ data: bytes }).promise;
      if (cancelled) return;
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(1.6, 620 / base.width);
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
      if (!cancelled) setState({ pages: doc.numPages });
    })().catch(() => {
      if (!cancelled) setState({ pages: -1, error: true });
    });
    return () => { cancelled = true; };
  }, [file]);

  return (
    <div className="card-flat" style={{ padding: 10, display: 'grid', gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="label">Preview</span>
        <span className="hint">
          {state.error ? 'cannot render' : state.pages > 0 ? state.pages + ' pages' : 'rendering…'}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        style={{ maxWidth: '100%', height: 'auto', borderRadius: 6, border: '1px solid var(--edge)', background: '#fff' }}
      />
    </div>
  );
}
