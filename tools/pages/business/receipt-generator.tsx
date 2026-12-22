'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PAYMENT_METHODS: [string, string, string][] = [
  ['Bank transfer', '银行转账', 'Bank transfer'],
  ['Cash', '现金', 'Cash'],
  ['Card', '刷卡', 'Card'],
  ['Online payment', '在线支付', 'Online payment'],
];

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="tk-result-tile">
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** Receipt Generator: paid stamp, payment method, live receipt preview and print-to-PDF (T5). */
export default function ReceiptGeneratorPage({ locale }: PageProps) {
  const tool = useTool('receipt-generator');
  const c = wsCopy(locale);
  const [method, setMethod] = useState('Bank transfer');
  if (!tool.spec) return <ToolLoading />;

  const rows = tool.text.split(/\r?\n/).map((line) => line.split('|').map((v) => v.trim())).filter((parts) => parts[0]);
  const taxRate = Number(tool.opts.tax ?? 0) || 0;
  const currency = String(tool.opts.currency ?? '$');
  const docNumber = String(tool.opts.number ?? 'DOC-001');
  const subtotal = rows.reduce((sum, parts) => sum + (Number(parts[1]) || 1) * (Number(parts[2]) || 0), 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;
  const money = (value: number) => currency + value.toFixed(2);

  const raw = tool.result?.html ?? '';
  const stamp = '<div style="display:inline-block;margin:10px 0 2px;padding:4px 10px;border:2px solid #0b1f66;border-radius:4px;font-weight:800;letter-spacing:.12em;color:#0b1f66">PAID</div>';
  const html = raw
    ? raw
        .replace('<h2>Bill to</h2>', () => '<h2>Received from</h2>')
        .replace('<p class="total">', () => '<p class="muted">Paid via: ' + method + '</p>' + stamp + '<p class="total">')
    : '';
  const fileName = (docNumber.trim() || 'receipt').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '收据预览', 'Receipt preview');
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
        {tool.error ? tool.error : tool.busy ? c.running : html ? `${docNumber} · ${uiText(locale, '已收', 'Paid')} ${money(total)} · ${method}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '收据信息', 'Receipt details')} meta={docNumber}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="number" />
            <FieldControl tool={tool} locale={locale} name="currency" />
            <FieldControl tool={tool} locale={locale} name="from" label={uiText(locale, '收款方', 'Payee')} />
            <FieldControl tool={tool} locale={locale} name="to" label={uiText(locale, '付款方', 'Payer')} />
            <FieldControl tool={tool} locale={locale} name="tax" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '付款方式', 'Payment method')}</span>
              <select className="ws-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                {PAYMENT_METHODS.map(([value, zh, en]) => <option key={value} value={value}>{uiText(locale, zh, en)}</option>)}
              </select>
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <FieldControl tool={tool} locale={locale} name="notes" />
            </div>
          </FieldGrid>
        </Card>
        <Card title={uiText(locale, '明细', 'Line items')} meta={`${rows.length} ${uiText(locale, '条', 'items')}`}>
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
            <Tile label={uiText(locale, '已付金额', 'Amount paid')} value={money(total)} />
            <Tile label={uiText(locale, '其中税额', 'Included tax')} value={money(tax)} hint={taxRate + '%'} />
            <Tile label={uiText(locale, '明细项', 'Items')} value={String(rows.length)} />
            <Tile label={uiText(locale, '付款方式', 'Payment method')} value={uiText(locale, PAYMENT_METHODS.find((m) => m[0] === method)?.[1] ?? method, method)} />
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
