'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function categoryLabel(locale: string, key: string): string {
  if (key === 'underweight') return uiText(locale, '偏瘦', 'Underweight');
  if (key === 'normal') return uiText(locale, '正常', 'Normal');
  if (key === 'overweight') return uiText(locale, '超重', 'Overweight');
  if (key === 'obese') return uiText(locale, '肥胖', 'Obese');
  return key;
}

/** BMI Calculator: weight + height, BMI tile, category and healthy-weight range (T5). */
export default function BmiCalculatorPage({ locale }: PageProps) {
  const tool = useTool('bmi-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = out.match(/^BMI:\s*([\d.]+)\s*\((\w+)\)$/);
  const heightCm = Number(tool.opts.height ?? 175);
  const heightM = heightCm / 100;
  const range = heightM > 0
    ? (18.5 * heightM * heightM).toFixed(1) + ' – ' + (24.9 * heightM * heightM).toFixed(1) + ' kg'
    : '—';
  const category = m ? categoryLabel(locale, m[2]) : '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={m ? 'ok' : undefined}>
        {tool.error ? tool.error : m ? 'BMI ' + m[1] + ' · ' + category : (out || c.inputPlaceholder)}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '体重与身高', 'Weight & height')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '体重 (kg)', 'Weight (kg)')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="0.1"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="height" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {m ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>BMI</span>
                <strong className="mono" style={{ fontSize: 30 }}>{m[1]}</strong>
                <small>{category}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '分类', 'Category')}</span>
                <strong>{category}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '健康体重范围', 'Healthy weight range')}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{range}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
