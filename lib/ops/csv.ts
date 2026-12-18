export function parseCsv(text: string, delimiter = ','): string[][] {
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
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function toCsv(rows: (string | number | boolean | null | undefined)[][], delimiter = ','): string {
  return rows.map((row) => row.map((cell) => {
    const value = String(cell ?? '');
    return /[",\n\r]/.test(value) || value.includes(delimiter) ? '"' + value.replace(/"/g, '""') + '"' : value;
  }).join(delimiter)).join('\n');
}

export const csvToJson = (text: string, hasHeader = true, delimiter = ','): string => {
  const rows = parseCsv(text, delimiter);
  if (!hasHeader) return JSON.stringify(rows, null, 2);
  const header = rows[0];
  return JSON.stringify(rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h.trim() || 'col' + i, r[i] ?? '']))), null, 2);
};

export const jsonToCsv = (text: string, delimiter = ','): string => {
  const data = JSON.parse(text);
  const rows: unknown[][] = Array.isArray(data) ? data : [data];
  if (rows.length === 0) return '';
  if (Array.isArray(rows[0])) return toCsv(rows as (string | number)[][], delimiter);
  const records = rows as unknown as Record<string, unknown>[];
  const header = [...new Set(records.flatMap((r) => Object.keys(r)))];
  return toCsv([header as string[], ...records.map((r) => header.map((h) => String(r[h] ?? '')))], delimiter);
};

export function csvStats(text: string, delimiter = ','): string {
  const rows = parseCsv(text, delimiter);
  if (!rows.length) return 'empty';
  const width = Math.max(...rows.map((r) => r.length));
  return ['rows: ' + rows.length, 'columns: ' + width, 'cells: ' + rows.reduce((s, r) => s + r.length, 0), '', 'header: ' + (rows[0] ?? []).join(' | ')].join('\n');
}

export function transposeCsv(text: string, delimiter = ','): string {
  const rows = parseCsv(text, delimiter);
  const width = Math.max(...rows.map((r) => r.length));
  const out = Array.from({ length: width }, (_, c) => rows.map((r) => r[c] ?? ''));
  return toCsv(out, delimiter);
}
