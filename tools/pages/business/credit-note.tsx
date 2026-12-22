'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const REASONS: [string, string, string][] = [
  ['Returned goods', '退货', 'Returned goods'],
  ['Damaged goods', '货物损坏', 'Damaged goods'],
  ['Overcharge', '多收费用', 'Overcharge'],
  ['Discount', '折扣', 'Discount'],
];

interface Row { qty: number; price: number }

const parseRows = (text: string): Row[] => text.split(/\r?\n/).map((line) => line.split('|').map((v) => v.trim())).filter((parts) => parts[0]).map((parts) => ({ qty: Number(parts[1]) || 1, price: Number(parts[2]) || 0 }));

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="tk-result-tile">
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** Credit Note: refund / invoice-correction note with a reason line and printable preview (T5). */
export default function CreditNotePage({ locale }: PageProps) {
  const tool = useTool('credit-note');
  const c = wsCopy(locale);
  const [reason, setReason] = useState('Returned goods');
  if (!tool.spec) return <ToolLoading />;

  const rows = parseRows(tool.text);
  const taxRate = Number(tool.opts.tax ?? 0) || 0;
  const currency = String(tool.opts.currency ?? '$');
  const docNumber = String(tool.opts.number ?? 'DOC-001');
  const subtotal = rows.reduce((sum, row) => sum + row.qty * row.price, 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;
  const money = (value: number) => currency + value.toFixed(2);

  const raw = tool.result?.html ?? '';
  const html = raw ? raw.replace('<h2>Bill to</h2>', () => '<p class="muted">Reason for credit: ' + reason + '</p><h2>Customer</h2>') : '';
  const fileName = (docNumber.trim() || 'credit-note').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '贷项通知单预览', 'Credit note preview');
  const printDoc = () => {
    if (!html) return;
    const win = window.open('', '_blank', 'width=900,height=1000');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };
  const downloadDoc = () => {
    if (html) downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), fileName);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!html} onClick={printDoc}><Icon name="file-text" size={14} />{printLabel}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!html} onClick={downloadDoc}><Icon name="download" size={14} />{downloadLabel}</button>
      </ToolActions>
      <ToolStatus tone={tool.error || tool.result?.tone === 'error' ? 'error' : html ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : html ? `${docNumber} · ${rows.length} ${uiText(locale, '条明细', 'items')} · ${uiText(locale, '贷项总额', 'Credit total')} ${money(total)}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '贷项信息', 'Credit details')} meta={docNumber}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="number" />
            <FieldControl tool={tool} locale={locale} name="currency" />
            <FieldControl tool={tool} locale={locale} name="from" label={uiText(locale, '开票方', 'Issuer')} />
            <FieldControl tool={tool} locale={locale} name="to" label={uiText(locale, '客户', 'Customer')} />
            <FieldControl tool={tool} locale={locale} name="tax" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '贷项原因', 'Reason for credit')}</span>
              <select className="ws-select" value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map(([value, zh, en]) => <option key={value} value={value}>{uiText(locale, zh, en)}</option>)}
              </select>
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <FieldControl tool={tool} locale={locale} name="notes" />
            </div>
          </FieldGrid>
        </Card>
        <Card title={uiText(locale, '贷项明细', 'Credit items')} meta={`${rows.length} ${uiText(locale, '条', 'items')}`}>
          <div className="tk-form" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '明细项（每行：名称 | 数量 | 单价）', 'Items (one per line: name | qty | price)')}</span>
              <textarea className="ws-input ws-input-area" rows={5} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '每行一条，用竖线分隔名称、数量和单价。', 'One item per line, separated by pipes.')}</small>
            </label>
          </div>
        </Card>
        <Card
          title={previewTitle}
          meta={money(total)}
          tools={html ? (
            <>
              <button className="ws-icon-btn" type="button" title={printLabel} aria-label={printLabel} onClick={printDoc}><Icon name="file-text" size={15} /></button>
              <button className="ws-icon-btn" type="button" title={downloadLabel} aria-label={downloadLabel} onClick={downloadDoc}><Icon name="download" size={15} /></button>
            </>
          ) : undefined}
        >
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <Tile label={uiText(locale, '小计', 'Subtotal')} value={money(subtotal)} />
            <Tile label={specText(locale, 'Tax %')} value={money(tax)} hint={taxRate + '%'} />
            <Tile label={uiText(locale, '贷项总额', 'Credit total')} value={money(total)} />
            <Tile label={uiText(locale, '明细项', 'Items')} value={String(rows.length)} />
          </div>
          {html ? (
            <iframe title={previewTitle} srcDoc={html} sandbox="" style={{ display: 'block', width: '100%', height: 620, border: 0, borderTop: '1px solid var(--edge)', background: '#fff' }} />
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
