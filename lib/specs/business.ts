import type { Spec } from '@/lib/runner/types';
import { documentBody, htmlDoc, parseItems } from '@/lib/ops/doc';
import * as Calc from '@/lib/ops/calc';
import { f, textSpec } from './helpers';

const ITEMS = 'Web design | 1 | 1200\nHosting (year) | 12 | 15\nSupport | 3 | 80';

const doc = (kind: string): Spec => textSpec(ITEMS, (c) => {
  const body = documentBody({
    kind,
    number: String(c.opts.number ?? 'DOC-001'),
    date: new Date().toISOString().slice(0, 10),
    from: String(c.opts.from ?? 'Your Company · hello@example.com'),
    to: String(c.opts.to ?? 'Client Name · client@example.com'),
    items: parseItems(c.text),
    taxRate: Number(c.opts.tax ?? 0),
    currency: String(c.opts.currency ?? '$'),
    notes: String(c.opts.notes ?? ''),
  });
  return { html: htmlDoc(kind, body), text: '' };
}, [f.text('number', 'Document number', 'DOC-001'), f.text('from', 'From', 'Your Company · hello@example.com'), f.text('to', 'Bill to', 'Client Name · client@example.com'), f.num('tax', 'Tax %', 0, 0, 50), f.text('currency', 'Currency', '$'), f.area('notes', 'Notes', 'Thanks for your business.')]);

const money = (label: string, value: number): string => label + ': ' + value.toFixed(2);

export const BUSINESS_SPECS: Record<string, Spec> = {
  'invoice-generator': doc('invoice'),
  'quote-generator': doc('quote'),
  'receipt-generator': doc('receipt'),
  'purchase-order': doc('purchase order'),
  'proforma-invoice': doc('proforma invoice'),
  'credit-note': doc('credit note'),
  'packing-slip': doc('packing slip'),
  'bill-generator': doc('bill'),
  'expense-report': doc('expense report'),
  'break-even-calculator': textSpec('1000', (c) => { const fixed = Number(c.text) || 0; const price = Number(c.opts.price ?? 50); const variable = Number(c.opts.variable ?? 30); const margin = price - variable; return { text: 'margin per unit: ' + margin.toFixed(2) + '\nbreak-even units: ' + (margin > 0 ? Math.ceil(fixed / margin) : 'never') }; }, [f.num('price', 'Price', 50, 1), f.num('variable', 'Variable cost', 30, 0)]),
  'commission-calculator': textSpec('2500', (c) => ({ text: money('commission', (Number(c.text) || 0) * (Number(c.opts.rate ?? 5) / 100)) }), [f.num('rate', 'Rate %', 5, 0, 50, 0.1)]),
  'conversion-rate': textSpec('420', (c) => ({ text: Calc.pct(Number(c.text) || 0, Number(c.opts.visitors ?? 8400)) + ' conversion rate' }), [f.num('visitors', 'Visitors', 8400, 1)]),
  'cpc-calculator': textSpec('320', (c) => ({ text: 'CPC: ' + ((Number(c.text) || 0) / Math.max(1, Number(c.opts.clicks ?? 40))).toFixed(2) }), [f.num('clicks', 'Clicks', 40, 1)]),
  'cpm-calculator': textSpec('320', (c) => ({ text: 'CPM: ' + (((Number(c.text) || 0) / Math.max(1, Number(c.opts.impressions ?? 10000))) * 1000).toFixed(2) }), [f.num('impressions', 'Impressions', 10000, 1)]),
  'ctr-calculator': textSpec('120', (c) => ({ text: 'CTR: ' + Calc.pct(Number(c.text) || 0, Number(c.opts.impressions ?? 5000)) }), [f.num('impressions', 'Impressions', 5000, 1)]),
  'freelance-rate-calculator': textSpec('4000', (c) => { const target = Number(c.text) || 0; const hours = Number(c.opts.hours ?? 40); const weeks = Number(c.opts.weeks ?? 46); return { text: 'hourly: ' + (target / Math.max(1, hours * weeks)).toFixed(2) + '\ndaily (8h): ' + ((target / Math.max(1, hours * weeks)) * 8).toFixed(2) }; }, [f.num('hours', 'Billable hours / week', 40, 1, 80), f.num('weeks', 'Weeks / year', 46, 1, 52)]),
  'invoice-hours': textSpec('8\n6.5\n7', (c) => { const values = c.text.split(/\n/).map(Number).filter((n) => Number.isFinite(n)); const rate = Number(c.opts.rate ?? 50); return { text: 'hours: ' + values.reduce((s, v) => s + v, 0) + '\namount: ' + (values.reduce((s, v) => s + v, 0) * rate).toFixed(2) }; }, [f.num('rate', 'Hourly rate', 50, 1)]),
  'markup-calculator': textSpec('80', (c) => { const cost = Number(c.text) || 0; const markup = Number(c.opts.markup ?? 25); const price = cost * (1 + markup / 100); return { text: 'price: ' + price.toFixed(2) + '\nmargin: ' + Calc.pct(price - cost, price) }; }, [f.num('markup', 'Markup %', 25, 0, 500)]),
  'profit-margin': textSpec('120', (c) => { const revenue = Number(c.text) || 0; const cost = Number(c.opts.cost ?? 80); return { text: 'profit: ' + (revenue - cost).toFixed(2) + '\nmargin: ' + Calc.pct(revenue - cost, revenue) + '\nmarkup: ' + Calc.pct(revenue - cost, Math.max(1, cost)) }; }, [f.num('cost', 'Cost', 80, 0)]),
  'revenue-calculator': textSpec('49', (c) => { const price = Number(c.text) || 0; const units = Number(c.opts.units ?? 1000); const cost = Number(c.opts.cost ?? 10); return { text: 'revenue: ' + (price * units).toFixed(2) + '\ncost: ' + (cost * units).toFixed(2) + '\nprofit: ' + ((price - cost) * units).toFixed(2) }; }, [f.num('units', 'Units', 1000, 0), f.num('cost', 'Unit cost', 10, 0)]),
  'roas-calculator': textSpec('5000', (c) => ({ text: 'ROAS: ' + ((Number(c.text) || 0) / Math.max(1, Number(c.opts.spend ?? 1000))).toFixed(2) + 'x' }), [f.num('spend', 'Ad spend', 1000, 1)]),
  'roi-calculator': textSpec('1500', (c) => { const gain = Number(c.text) || 0; const cost = Number(c.opts.cost ?? 1000); return { text: 'ROI: ' + Calc.pct(gain - cost, Math.max(1, cost)) }; }, [f.num('cost', 'Cost', 1000, 1)]),
  'salary-calculator': textSpec('80000', (c) => { const annual = Number(c.text) || 0; const hours = Number(c.opts.hours ?? 2080); return { text: 'monthly: ' + (annual / 12).toFixed(2) + '\nbiweekly: ' + (annual / 26).toFixed(2) + '\nhourly: ' + (annual / Math.max(1, hours)).toFixed(2) }; }, [f.num('hours', 'Hours / year', 2080, 1)]),
};
