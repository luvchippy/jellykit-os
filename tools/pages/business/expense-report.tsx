'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const STATUSES: [string, string, string][] = [
  ['Draft', '草稿', 'Draft'],
  ['Submitted', '已提交', 'Submitted'],
  ['Approved', '已批准', 'Approved'],
  ['Reimbursed', '已报销', 'Reimbursed'],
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

/** Expense Report: itemised reimbursement claim with status line and printable preview (T5). */
export default function ExpenseReportPage({ locale }: PageProps) {
  const tool = useTool('expense-report');
  const c = wsCopy(locale);
  const [status, setStatus] = useState('Submitted');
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
  const html = raw ? raw.replace('<h2>Bill to</h2>', () => '<p class="muted">Status: ' + status + '</p><h2>Approved by</h2>') : '';
  const fileName = (docNumber.trim() || 'expense-report').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '报销单预览', 'Expense report preview');
  const statusLabel = uiText(locale, STATUSES.find((item) => item[0] === status)?.[1] ?? status, status);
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
        {tool.error ? tool.error : tool.busy ? c.running : html ? `${docNumber} · ${rows.length} ${uiText(locale, '条费用', 'items')} · ${uiText(locale, '可报销', 'reimbursable')} ${money(total)} · ${statusLabel}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '报销信息', 'Report details')} meta={docNumber}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="number" />
            <FieldControl tool={tool} locale={locale} name="currency" />
            <FieldControl tool={tool} locale={locale} name="from" label={uiText(locale, '报销人', 'Claimant')} />
            <FieldControl tool={tool} locale={locale} name="to" label={uiText(locale, '审批人', 'Approver')} />
            <FieldControl tool={tool} locale={locale} name="tax" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '报销状态', 'Report status')}</span>
              <select className="ws-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map(([value, zh, en]) => <option key={value} value={value}>{uiText(locale, zh, en)}</option>)}
              </select>
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <FieldControl tool={tool} locale={locale} name="notes" />
            </div>
          </FieldGrid>
        </Card>
        <Card title={uiText(locale, '费用明细', 'Expense items')} meta={`${rows.length} ${uiText(locale, '条', 'items')}`}>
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
            <Tile label={uiText(locale, '可报销总额', 'Reimbursable total')} value={money(total)} />
            <Tile label={uiText(locale, '报销状态', 'Report status')} value={statusLabel} />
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
