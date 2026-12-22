'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="tk-result-tile">
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** Timesheet to Invoice: hours per line times hourly rate, with an invoice preview and print/download (T5). */
export default function InvoiceHoursPage({ locale }: PageProps) {
  const tool = useTool('invoice-hours');
  const c = wsCopy(locale);
  const [client, setClient] = useState('Client Name');
  const [invoiceNo, setInvoiceNo] = useState('INV-001');
  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const hours = lines.find((line) => line.startsWith('hours:'))?.slice(6).trim() ?? '—';
  const amount = lines.find((line) => line.startsWith('amount:'))?.slice(7).trim() ?? '—';
  const rate = Number(tool.opts.rate ?? 0) || 0;
  const entries = tool.text.split(/\r?\n/).map(Number).filter((n) => Number.isFinite(n));
  const rows = entries.map((h, index) => ({ index: index + 1, hours: h, amount: h * rate }));
  const totalHours = entries.reduce((sum, h) => sum + h, 0);
  const totalAmount = totalHours * rate;
  const today = new Date().toISOString().slice(0, 10);
  const rowHtml = rows.map((row) => '<tr><td>' + row.index + '</td><td>' + row.hours + '</td><td>' + rate.toFixed(2) + '</td><td>' + row.amount.toFixed(2) + '</td></tr>').join('');
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>Invoice ' + esc(invoiceNo) + '</title><style>body{font-family:Inter,system-ui,sans-serif;color:#1c2340;margin:32px;line-height:1.5}h1{font-size:28px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border-bottom:1px solid #d8dcf0;padding:8px;text-align:left;font-size:13px}th{background:#eef2ff;font-weight:700}.muted{color:#5b6485;font-size:12.5px}.total{font-size:18px;font-weight:800;text-align:right;margin-top:12px}.brand{display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid #0b1f66;padding-bottom:10px}</style></head><body><div class="brand"><div><h1>INVOICE</h1><div class="muted">#' + esc(invoiceNo) + ' · ' + today + '</div></div><div class="muted">Bill to: ' + esc(client) + '</div></div><table><thead><tr><th>#</th><th>Hours</th><th>Rate</th><th>Amount</th></tr></thead><tbody>' + rowHtml + '</tbody></table><p class="total">Hours ' + totalHours + '<br><strong>Total ' + totalAmount.toFixed(2) + '</strong></p></body></html>';
  const fileName = (invoiceNo.trim() || 'invoice').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '发票预览', 'Invoice preview');
  const printDoc = () => {
    const win = window.open('', '_blank', 'width=900,height=1000');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };
  const downloadDoc = () => {
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), fileName);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!tool.result} onClick={printDoc}><Icon name="file-text" size={14} />{printLabel}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!tool.result} onClick={downloadDoc}><Icon name="download" size={14} />{downloadLabel}</button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '总工时', 'Total hours')} ${hours} · ${uiText(locale, '账单金额', 'Invoice amount')} ${amount}`}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '发票信息', 'Invoice details')} meta={invoiceNo}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '发票编号', 'Invoice number')}</span>
              <input className="ws-input" type="text" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '客户名称', 'Client name')}</span>
              <input className="ws-input" type="text" value={client} onChange={(e) => setClient(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
          </FieldGrid>
        </Card>
        <Card title={uiText(locale, '工时列表', 'Timesheet')} meta={`${entries.length} ${uiText(locale, '条工时', 'entries')}`}>
          <div className="tk-form" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '工时（每行一个）', 'Hours (one entry per line)')}</span>
              <textarea className="ws-input ws-input-area" rows={6} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '每行填写一个计费工时，例如 8 或 6.5。', 'One billable entry per line, for example 8 or 6.5.')}</small>
            </label>
          </div>
        </Card>
        <Card
          title={previewTitle}
          meta={invoiceNo}
          tools={tool.result ? (
            <>
              <button className="ws-icon-btn" type="button" title={printLabel} aria-label={printLabel} onClick={printDoc}><Icon name="file-text" size={15} /></button>
              <button className="ws-icon-btn" type="button" title={downloadLabel} aria-label={downloadLabel} onClick={downloadDoc}><Icon name="download" size={15} /></button>
            </>
          ) : undefined}
        >
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <Tile label={uiText(locale, '总工时', 'Total hours')} value={hours} />
            <Tile label={uiText(locale, '账单金额', 'Invoice amount')} value={amount} hint={uiText(locale, '总工时 × 时薪', 'Hours × rate')} />
            <Tile label={uiText(locale, '计费条目', 'Entries')} value={String(entries.length)} />
            <Tile label={uiText(locale, '时薪', 'Hourly rate')} value={rate.toFixed(2)} />
          </div>
          {tool.result ? (
            <iframe title={previewTitle} srcDoc={html} sandbox="" style={{ display: 'block', width: '100%', height: 620, border: 0, borderTop: '1px solid var(--edge)', background: '#fff' }} />
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
