'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Row { qty: number; price: number }

const parseRows = (text: string): Row[] => text.split(/\r?\n/).map((line) => line.split('|').map((v) => v.trim())).filter((parts) => parts[0]).map((parts) => ({ qty: Number(parts[1]) || 1, price: Number(parts[2]) || 0 }));

function Tile({ label, value, hint, wide = false }: { label: string; value: string; hint?: string; wide?: boolean }) {
  return (
    <div className={'tk-result-tile' + (wide ? ' tk-result-tile--wide' : '')}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** Quote / Estimate Generator: line items, tax, validity countdown and printable quote preview (T5). */
export default function QuoteGeneratorPage({ locale }: PageProps) {
  const tool = useTool('quote-generator');
  const c = wsCopy(locale);
  const [validDays, setValidDays] = useState(30);
  if (!tool.spec) return <ToolLoading />;

  const rows = parseRows(tool.text);
  const taxRate = Number(tool.opts.tax ?? 0) || 0;
  const currency = String(tool.opts.currency ?? '$');
  const docNumber = String(tool.opts.number ?? 'DOC-001');
  const subtotal = rows.reduce((sum, row) => sum + row.qty * row.price, 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;
  const money = (value: number) => currency + value.toFixed(2);
  const days = Math.max(0, Math.round(Number(validDays) || 0));
  const validUntil = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

  const raw = tool.result?.html ?? '';
  const html = raw ? raw.replace('<h2>Bill to</h2>', () => '<p class="muted">Valid for ' + days + ' days · valid until ' + validUntil + '</p><h2>Prepared for</h2>') : '';
  const fileName = (docNumber.trim() || 'quote').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '报价单预览', 'Quote preview');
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
        {tool.error ? tool.error : tool.busy ? c.running : html ? `${docNumber} · ${rows.length} ${uiText(locale, '条明细', 'items')} · ${money(total)} · ${uiText(locale, '有效期至', 'valid until')} ${validUntil}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '报价信息', 'Quote details')} meta={docNumber}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="number" />
            <FieldControl tool={tool} locale={locale} name="currency" />
            <FieldControl tool={tool} locale={locale} name="from" label={uiText(locale, '报价方', 'Quoted by')} />
            <FieldControl tool={tool} locale={locale} name="to" label={uiText(locale, '客户', 'Prepared for')} />
            <FieldControl tool={tool} locale={locale} name="tax" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '有效期（天）', 'Valid for (days)')}</span>
              <input className="ws-input" type="number" min={0} max={365} step={1} value={validDays} onChange={(e) => setValidDays(Number(e.target.value) || 0)} />
              <small>{uiText(locale, '报价从今天起计算有效期。', 'The quote is valid starting today.')}</small>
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
            <Tile label={uiText(locale, '小计', 'Subtotal')} value={money(subtotal)} />
            <Tile label={specText(locale, 'Tax %')} value={money(tax)} hint={taxRate + '%'} />
            <Tile label={uiText(locale, '合计', 'Total')} value={money(total)} />
            <Tile label={uiText(locale, '有效期至', 'Valid until')} value={validUntil} hint={`${days} ${uiText(locale, '天', 'days')}`} />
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
