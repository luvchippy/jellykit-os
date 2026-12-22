'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** Fuel Cost Calculator: distance, consumption and fuel price → litres and trip cost (T5). */
export default function FuelCostCalculatorPage({ locale }: PageProps) {
  const tool = useTool('fuel-cost-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const litres = map.litres ?? '';
  const cost = map.cost ?? '';
  const km = Number(tool.text);
  const consumption = Number(tool.opts.consumption ?? 7.5);
  const price = Number(tool.opts.price ?? 1.7);
  const costNum = Number(cost);
  const perKm = km > 0 && Number.isFinite(costNum) ? costNum / km : null;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : cost ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : cost
            ? uiText(locale, '油费', 'Fuel cost') + ' ' + cost + ' · ' + litres + ' L · ' + consumption + ' L/100 km · ' + price
            : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '行程与油耗', 'Trip & consumption')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '行驶里程 (km)', 'Trip distance (km)')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="consumption" />
            <FieldControl tool={tool} locale={locale} name="price" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={tool.text.trim() ? tool.text + ' km' : undefined}>
          {cost ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '油费', 'Fuel cost')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{cost}</strong>
                <small>{uiText(locale, '按每升', 'at')} {price} {uiText(locale, '计算', 'per litre')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '所需燃油', 'Fuel needed')}</span>
                <strong className="mono">{litres} <small>L</small></strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '每公里油费', 'Cost per km')}</span>
                <strong className="mono">{perKm === null ? '—' : perKm.toFixed(3)}</strong>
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
