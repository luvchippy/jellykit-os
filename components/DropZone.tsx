'use client';

import { useState, type DragEvent } from 'react';
import { recordFiles } from '@/lib/recent-files';

export function DropZone({
  accept,
  multiple,
  onFiles,
  label,
  hint,
}: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label: string;
  hint?: string;
}) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length) { void recordFiles(multiple ? files : [files[0]]); onFiles(multiple ? files : [files[0]]); }
  };

  return (
    <div
      className="dropzone"
      data-dragging={dragging}
      role="button"
      tabIndex={0}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => (document.getElementById('dz-input') as HTMLInputElement | null)?.click()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (document.getElementById('dz-input') as HTMLInputElement | null)?.click(); } }}
    >
      <div className="big">{label}</div>
      {hint && <div className="small">{hint}</div>}
      <div className="small dz-tap">{'Tap here to choose files'}</div>
      <input
        id="dz-input"
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) { void recordFiles(files); onFiles(files); }
          e.currentTarget.value = '';
        }}
      />
    </div>
  );
}
