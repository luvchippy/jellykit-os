import type { OutFile } from '@/lib/runner/types';

export function printHtml(html: string): void {
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

export function htmlDoc(title: string, body: string, css = ''): string {
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + title + '</title><style>body{font-family:Inter,system-ui,sans-serif;color:#1c2340;margin:32px;line-height:1.5}h1{font-size:28px;margin:0 0 4px}h2{font-size:16px;margin:24px 0 8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border-bottom:1px solid #d8dcf0;padding:8px;text-align:left;font-size:13px}th{background:#eef2ff;font-weight:700}.muted{color:#5b6485;font-size:12.5px}.total{font-size:18px;font-weight:800;text-align:right;margin-top:12px}.brand{display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid #0b1f66;padding-bottom:10px}' + css + '</style></head><body>' + body + '</body></html>';
}

export interface LineItem { description: string; qty: number; price: number }

export function documentBody(opts: {
  kind: string;
  number: string;
  date: string;
  from: string;
  to: string;
  items: LineItem[];
  taxRate: number;
  currency: string;
  notes: string;
}): string {
  const subtotal = opts.items.reduce((s, i) => s + i.qty * i.price, 0);
  const tax = (subtotal * opts.taxRate) / 100;
  const money = (v: number) => opts.currency + v.toFixed(2);
  const rows = opts.items.map((i) => '<tr><td>' + i.description + '</td><td>' + i.qty + '</td><td>' + money(i.price) + '</td><td>' + money(i.qty * i.price) + '</td></tr>').join('');
  return '<div class="brand"><div><h1>' + opts.kind.toUpperCase() + '</h1><div class="muted">#' + opts.number + ' · ' + opts.date + '</div></div><div class="muted">' + opts.from + '</div></div>' +
    '<h2>Bill to</h2><div>' + opts.to + '</div>' +
    '<table><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="total">Subtotal ' + money(subtotal) + '<br>Tax ' + opts.taxRate + '% ' + money(tax) + '<br><strong>Total ' + money(subtotal + tax) + '</strong></p>' +
    (opts.notes ? '<h2>Notes</h2><div class="muted">' + opts.notes + '</div>' : '');
}

export function parseItems(text: string): LineItem[] {
  return text.split('\n').map((line) => line.split('|').map((v) => v.trim())).filter((parts) => parts[0]).map((parts) => ({ description: parts[0], qty: Number(parts[1]) || 1, price: Number(parts[2]) || 0 }));
}

export async function socialImage(width: number, height: number, title: string, subtitle: string, background: string, color: string): Promise<OutFile[]> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, background);
  gradient.addColorStop(1, '#8ea2ff');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,.12)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(width * (0.1 + i * 0.17), height * (0.15 + (i % 3) * 0.28), Math.min(width, height) * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  const pad = Math.round(width * 0.08);
  const titleSize = Math.round(Math.min(width / Math.max(12, title.length), height * 0.18));
  ctx.fillStyle = color;
  ctx.font = '900 ' + titleSize + 'px Inter, ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'top';
  const words = title.split(' ');
  let line = '';
  let y = pad;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > width - pad * 2 && line) { ctx.fillText(line, pad, y); y += titleSize * 1.12; line = word; }
    else line = test;
  }
  ctx.fillText(line, pad, y);
  if (subtitle) {
    ctx.font = '600 ' + Math.round(titleSize * 0.38) + 'px Inter, ui-sans-serif, system-ui, sans-serif';
    ctx.globalAlpha = 0.85;
    ctx.fillText(subtitle, pad, height - pad - titleSize * 0.5);
    ctx.globalAlpha = 1;
  }
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
  return [{ name: 'image-' + width + 'x' + height + '.png', blob }];
}
