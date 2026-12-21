'use client';

import { useState, type DragEvent } from 'react';
import { recordFiles, readRecentFiles, type RecentFile } from '@/lib/recent-files';
import { DICT, type Locale } from '@/lib/i18n';

/** The big drop zone on the home page: records what you pick, never uploads it. */
export function HomeDropCard({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.en;
  const [over, setOver] = useState(false);
  const [picked, setPicked] = useState<RecentFile[]>([]);
  const [inputKey, setInputKey] = useState(0);

  const take = async (files: File[]) => {
    if (!files.length) return;
    await recordFiles(files);
    setPicked(readRecentFiles().slice(0, 6));
    setInputKey((k) => k + 1);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    void take(Array.from(e.dataTransfer.files ?? []));
  };

  return (
    <div
      className="drop-card"
      data-over={over}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div className="drop-plus">+</div>
      <h2 className="drop-title">{t.drop.title}</h2>
      <p className="drop-sub">{t.drop.sub}</p>
      <div className="chips">
        {t.drop.chips.map((chip) => <span className="chip" key={chip}>{chip}</span>)}
      </div>
      <div className="drop-actions">
        <label className="btn btn-primary">
          {t.drop.choose}
          <input
            key={inputKey}
            type="file"
            className="sr-only"
            multiple
            onChange={(e) => { void take(Array.from(e.target.files ?? [])); }}
          />
        </label>
        <span className="hint">{t.drop.paste} ⌘V</span>
      </div>
      {picked.length > 0 && (
        <div className="rt-files" style={{ marginTop: 12 }}>
          {picked.map((f) => (
            <span className="rt-file" key={f.name + f.at}>
              {f.thumb ? <img src={f.thumb} alt="" /> : <span className="rt-file-icon">•</span>}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
            </span>
          ))}
        </div>
      )}
      <div className="privacy-row">
        <i />
        <strong>{t.drop.hint}</strong>
        <span>· {t.home2.privacy}</span>
      </div>
    </div>
  );
}