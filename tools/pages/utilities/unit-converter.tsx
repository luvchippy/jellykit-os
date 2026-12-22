'use client';

import { useEffect } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TABLES } from '@/lib/ops/units';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Unit Converter: category, value and unit selects, backed by the spec engine's conversion table (T5). */
export default function UnitConverterPage({ locale }: PageProps) {
  const tool = useTool('unit-converter');
  const c = wsCopy(locale);
  const kind = String(tool.opts.kind ?? 'length');
  const units = Object.keys(TABLES[kind] ?? {});
  const from = String(tool.opts.from ?? '');
  const to = String(tool.opts.to ?? '');

  useEffect(() => {
    if (!tool.spec) return;
    const list = Object.keys(TABLES[kind] ?? {});
    if (!list.length) return;
    if (!list.includes(from)) tool.setOpt('from', list[0]);
    if (!list.includes(to)) tool.setOpt('to', list[1] ?? list[0]);
  }, [tool.spec, kind, from, to]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const fromShown = units.includes(from) ? from : units[0] ?? '';
  const toShown = units.includes(to) ? to : units[1] ?? fromShown;
  const swapLabel = uiText(locale, '交换单位', 'Swap units');
  const swap = () => {
    tool.setOpt('from', toShown);
    tool.setOpt('to', fromShown);
  };
  const eq = out.split(' = ');
  const leftParts = (eq[0] ?? '').split(' ');
  const fromValue = leftParts[0] ?? '';
  const fromUnit = leftParts.slice(1).join(' ');
  let resultNumber = eq[1] ?? '';
  let toUnit = '';
  if (eq.length > 1) {
    const cut = resultNumber.lastIndexOf(' ');
    if (cut > 0) {
      toUnit = resultNumber.slice(cut + 1);
      resultNumber = resultNumber.slice(0, cut);
    }
  }
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          tools={(
            <button className="ws-icon-btn" type="button" title={swapLabel} aria-label={swapLabel} onClick={swap}>
              <Icon name="arrow-right" size={15} />
            </button>
          )}
        >
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="kind" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'From unit')}</span>
              <select className="ws-select" value={fromShown} onChange={(e) => tool.setOpt('from', e.target.value)}>
                {units.map((unit) => <option key={unit} value={unit}>{specText(locale, unit)}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'To unit')}</span>
              <select className="ws-select" value={toShown} onChange={(e) => tool.setOpt('to', e.target.value)}>
                {units.map((unit) => <option key={unit} value={unit}>{specText(locale, unit)}</option>)}
              </select>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={specText(locale, 'Kind') + ': ' + specText(locale, kind)}>
          {out ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{specText(locale, fromUnit)} → {specText(locale, toUnit)}</span>
                <strong className="mono">{resultNumber || '—'} <small>{specText(locale, toUnit)}</small></strong>
                <small>{fromValue} {specText(locale, fromUnit)}</small>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
