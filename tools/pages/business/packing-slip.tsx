'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Row { qty: number }

const parseRows = (text: string): Row[] => text.split(/\r?\n/).map((line) => line.split('|').map((v) => v.trim())).filter((parts) => parts[0]).map((parts) => ({ qty: Number(parts[1]) || 1 }));
const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="tk-result-tile">
      <span>{label}</span>
      <strong className="mono">{value}</strong>
    </div>
  );
}

/** Packing Slip: no-price goods list with hidden price columns, tracking number and printable preview (T5). */
export default function PackingSlipPage({ locale }: PageProps) {
  const tool = useTool('packing-slip');
  const c = wsCopy(locale);
  const [tracking, setTracking] = useState('');
  if (!tool.spec) return <ToolLoading />;

  const rows = parseRows(tool.text);
  const docNumber = String(tool.opts.number ?? 'DOC-001');
  const totalQty = rows.reduce((sum, row) => sum + row.qty, 0);
  const today = new Date().toISOString().slice(0, 10);

  const raw = tool.result?.html ?? '';
  const hidePrices = '<style>table th:nth-child(3),table th:nth-child(4),table td:nth-child(3),table td:nth-child(4),p.total{display:none!important}</style>';
  const html = raw
    ? raw
        .replace('</head>', () => hidePrices + '</head>')
        .replace('<h2>Bill to</h2>', () => (tracking.trim() ? '<p class="muted">Tracking: ' + esc(tracking.trim()) + '</p>' : '') + '<h2>Ship to</h2>')
    : '';
  const fileName = (docNumber.trim() || 'packing-slip').replace(/[^\w.-]+/g, '-') + '.html';
  const printLabel = uiText(locale, '打印 / PDF', 'Print / PDF');
  const downloadLabel = uiText(locale, '下载 HTML', 'Download HTML');
  const previewTitle = uiText(locale, '装箱单预览', 'Packing slip preview');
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
        {tool.error ? tool.error : tool.busy ? c.running : html ? `${docNumber} · ${rows.length} ${uiText(locale, '项货物', 'items')} · ${uiText(locale, '共', 'total')} ${totalQty} ${uiText(locale, '件', 'pcs')}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '装箱信息', 'Shipment details')} meta={docNumber}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="number" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '物流单号', 'Tracking number')}</span>
              <input className="ws-input" type="text" value={tracking} placeholder="SF1234567890" onChange={(e) => setTracking(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="from" label={uiText(locale, '发货方', 'Shipper')} />
            <FieldControl tool={tool} locale={locale} name="to" label={uiText(locale, '收货方', 'Ship to')} />
            <div style={{ gridColumn: '1 / -1' }}>
              <FieldControl tool={tool} locale={locale} name="notes" />
            </div>
          </FieldGrid>
        </Card>
        <Card title={uiText(locale, '货物明细', 'Goods list')} meta={`${rows.length} ${uiText(locale, '条', 'items')}`}>
          <div className="tk-form" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '明细项（每行：名称 | 数量 | 单价）', 'Items (one per line: name | qty | price)')}</span>
              <textarea className="ws-input ws-input-area" rows={5} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '每行一条，用竖线分隔名称、数量和单价；装箱单不显示价格列。', 'One item per line, separated by pipes; prices are hidden on a packing slip.')}</small>
            </label>
          </div>
        </Card>
        <Card
          title={previewTitle}
          meta={docNumber}
          tools={html ? (
            <>
              <button className="ws-icon-btn" type="button" title={printLabel} aria-label={printLabel} onClick={printDoc}><Icon name="file-text" size={15} /></button>
              <button className="ws-icon-btn" type="button" title={downloadLabel} aria-label={downloadLabel} onClick={downloadDoc}><Icon name="download" size={15} /></button>
            </>
          ) : undefined}
        >
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <Tile label={uiText(locale, '货物项', 'Items')} value={String(rows.length)} />
            <Tile label={uiText(locale, '总件数', 'Total quantity')} value={String(totalQty)} />
            <Tile label={uiText(locale, '单据编号', 'Document number')} value={docNumber} />
            <Tile label={uiText(locale, '装箱日期', 'Date')} value={today} />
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
