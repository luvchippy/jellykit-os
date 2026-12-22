'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return Math.abs(value - Math.round(value)) < 0.005 ? String(Math.round(value)) : value.toFixed(2);
}

/** Aspect Ratio Calculator: source ratio + target width -> reduced ratio and scaled height (T5). */
export default function AspectRatioPage({ locale }: PageProps) {
  const tool = useTool('aspect-ratio');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rw = Math.max(1, Math.round(Math.abs(Number(tool.opts.w ?? 1920)) || 1));
  const rh = Math.max(1, Math.round(Math.abs(Number(tool.opts.h ?? 1080)) || 1));
  const g = gcd(rw, rh) || 1;
  const ratio = rw / g + ':' + rh / g;
  const decimal = (rw / rh).toFixed(4);
  const width = Number(tool.text);
  const validWidth = tool.text.trim() !== '' && Number.isFinite(width) && width > 0;
  const height = validWidth ? (width * rh) / rw : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={validWidth ? 'ok' : undefined}>
        {tool.error ? tool.error : validWidth ? ratio + ' · ' + formatNumber(width) + ' × ' + formatNumber(height) + ' px' : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '比例基准与目标宽度', 'Ratio base & target width')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '目标宽度 (px)', 'Target width (px)')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="w" hint={uiText(locale, '比例基准宽度', 'Ratio base width')} />
            <FieldControl tool={tool} locale={locale} name="h" hint={uiText(locale, '比例基准高度', 'Ratio base height')} />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {validWidth ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '比例', 'Ratio')}</span>
                  <strong className="mono">{ratio}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '小数比例', 'Decimal ratio')}</span>
                  <strong className="mono">{decimal}</strong>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '目标高度 (px)', 'Target height (px)')}</span>
                  <strong className="mono">{formatNumber(height)}</strong>
                  <small>{formatNumber(width) + ' × ' + formatNumber(height) + ' px · ' + ratio}</small>
                </div>
              </div>
              {out ? (
                <p className="tk-note" style={{ padding: '0 16px 14px' }}>
                  {uiText(locale, '引擎文本', 'Engine text')}: {out.replace(/\n/g, ' · ')}
                </p>
              ) : null}
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
