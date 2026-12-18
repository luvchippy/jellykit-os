'use client';

import { useState } from 'react';
import { copyText } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function CsvToJson({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [input, setInput] = useState('name,role\nAda,engineer\nGrace,admiral');
  const [hasHeader, setHasHeader] = useState(true);

  const rows = parseCsv(input);
  const data = hasHeader && rows.length > 0
    ? rows.slice(1).map((r) => Object.fromEntries(rows[0].map((h, i) => [h.trim() || 'col' + i, r[i] ?? ''])))
    : rows;
  const output = JSON.stringify(data, null, 2);

  return (
    <div className="grid-2">
      <div className="field">
        <span>CSV</span>
        <textarea className="textarea" rows={14} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
      </div>
      <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
        <label className="row" style={{ gap: 6, fontSize: 12.5, fontWeight: 700 }}>
          <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />
          {zh ? '首行是表头' : 'First row is a header'}
        </label>
        <div className="notice">{rows.length} {zh ? '行' : 'rows'}</div>
        <textarea className="textarea" rows={12} readOnly value={output} />
        <button className="btn" type="button" onClick={() => copyText(output)}>{zh ? '复制 JSON' : 'Copy JSON'}</button>
      </div>
    </div>
  );
}
