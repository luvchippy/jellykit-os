'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Electricity Cost Calculator: monthly kWh + price, plus an appliance watts/hours estimate (T5). */
export default function ElectricityCostCalculatorPage({ locale }: PageProps) {
  const tool = useTool('electricity-cost-calculator');
  const c = wsCopy(locale);
  const [wattsText, setWattsText] = useState('');
  const [hoursText, setHoursText] = useState('');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const costStr = readValue(out, 'cost').replace(/\s*per month\s*$/i, '').trim();
  const yearStr = readValue(out, 'year').trim();
  const price = Number(tool.opts.price ?? 0.15);
  const monthlyNum = Number(costStr);
  const daily = Number.isFinite(monthlyNum) ? (monthlyNum / 30).toFixed(2) : '';
  const hasResult = Boolean(costStr);
  const watts = Number(wattsText);
  const hours = Number(hoursText);
  const applianceValid = wattsText.trim() !== '' && hoursText.trim() !== '' && watts > 0 && hours > 0;
  const kwhMonth = applianceValid ? (watts * hours * 30) / 1000 : 0;
  const applianceCost = kwhMonth * price;
  const lang = locale === 'zh' ? 'zh-CN' : locale;
  const fmt = (value: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? costStr + ' / ' + uiText(locale, '月', 'mo') + ' · ' + yearStr + ' / ' + uiText(locale, '年', 'yr') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '月用电量与电价', 'Monthly usage & price')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '月用电量 (kWh)', 'Monthly kWh')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="price" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '每月电费', 'Monthly cost')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{costStr}</strong>
                <small>{tool.text + ' kWh × ' + price + ' / kWh'}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '每年电费', 'Yearly cost')}</span>
                <strong className="mono">{yearStr}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '每天约', 'Daily estimate')}</span>
                <strong className="mono">{daily}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '月用电量', 'Monthly usage')}</span>
                <strong className="mono">{tool.text} kWh</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '电价', 'Price per kWh')}</span>
                <strong className="mono">{String(price)}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
        <Card title={uiText(locale, '电器用电估算', 'Appliance estimate')}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '功率 (W)', 'Power (W)')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                placeholder="100"
                value={wattsText}
                onChange={(e) => setWattsText(e.target.value)}
              />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '每天使用小时', 'Hours per day')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                max={24}
                step="0.1"
                placeholder="5"
                value={hoursText}
                onChange={(e) => setHoursText(e.target.value)}
              />
            </label>
          </FieldGrid>
          {applianceValid ? (
            <div className="tk-result-grid" style={{ padding: '0 16px 16px' }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '每月用电量', 'Electricity / month')}</span>
                <strong className="mono">{kwhMonth.toFixed(2)} kWh</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '每月成本', 'Monthly cost')}</span>
                <strong className="mono">{fmt(applianceCost)}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '每天成本', 'Daily cost')}</span>
                <strong className="mono">{fmt(applianceCost / 30)}</strong>
              </div>
            </div>
          ) : (
            <p className="tk-note" style={{ padding: '0 16px 16px' }}>
              {uiText(locale, '输入电器功率和每天使用时长，估算每月用电量与成本。', 'Enter the appliance power and daily hours to estimate monthly usage and cost.')}
            </p>
          )}
        </Card>
      </Center>
    </>
  );
}
