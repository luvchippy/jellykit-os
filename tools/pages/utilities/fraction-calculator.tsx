'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const EXAMPLES = ['3/4 + 5/6', '1/2 - 1/3', '2/3 * 3/5', '5/6 / 2/3'];

/** Fraction Calculator: one expression field, simplified fraction and decimal tiles (T5). */
export default function FractionCalculatorPage({ locale }: PageProps) {
  const tool = useTool('fraction-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const parts = (lines[0] ?? '').split(' = ');
  const fraction = parts[0] ?? '';
  const decimal = parts[1] ?? '';
  const warn = tool.result?.tone === 'warn' || !(lines[0] ?? '').includes('=');
  const decimalNum = Number(decimal);
  const decimalText = decimal && Number.isFinite(decimalNum)
    ? decimalNum.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
    : decimal;
  const help = uiText(locale, '格式：a/b + c/d，运算符支持 + - * /', 'Format: a/b + c/d with + - * / operators');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={warn && out ? 'warn' : !warn && out ? 'ok' : undefined}>
        {tool.error ? tool.error : warn && out ? help : out || c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '分数表达式', 'Fraction expression')}
          meta={uiText(locale, '支持 + - * /', 'Supports + - * /')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '表达式', 'Expression')}</span>
              <input className="ws-input mono" type="text" placeholder="3/4 + 5/6" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{help}</small>
            </label>
          </div>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            {EXAMPLES.map((example) => (
              <button key={example} className="btn" type="button" onClick={() => tool.setText(example)}>{example}</button>
            ))}
          </div>
        </Card>
        <Card title={c.result}>
          {out && !warn ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '最简分数', 'Simplified fraction')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{fraction}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '小数值', 'Decimal value')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{decimalText}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '计算过程', 'Calculation')}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{tool.text.trim()} = {fraction}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out && warn ? help : c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
