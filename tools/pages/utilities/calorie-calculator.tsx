'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Calorie Calculator (TDEE): Mifflin-St Jeor BMR plus four activity levels (T5). */
export default function CalorieCalculatorPage({ locale }: PageProps) {
  const tool = useTool('calorie-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const bmr = readValue(out, 'BMR').replace(/\s*kcal$/i, '');
  const levels = [
    { key: 'sedentary', label: uiText(locale, '久坐', 'Sedentary') },
    { key: 'light', label: uiText(locale, '轻度活动', 'Light activity') },
    { key: 'moderate', label: uiText(locale, '中度活动', 'Moderate activity') },
    { key: 'active', label: uiText(locale, '高强度活动', 'Very active') },
  ].map((level) => ({ ...level, value: readValue(out, level.key) }));
  const hasResult = Boolean(bmr);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? 'BMR ' + bmr + ' · ' + levels[2].label + ' ' + levels[2].value : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '身体数据', 'Body data')}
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
            <FieldControl tool={tool} locale={locale} name="age" />
            <FieldControl tool={tool} locale={locale} name="sex" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>BMR</span>
                <strong className="mono">{bmr}</strong>
                <small>kcal / day</small>
              </div>
              {levels.map((level) => (
                <div className="tk-result-tile" key={level.key}>
                  <span>{level.label}</span>
                  <strong className="mono">{level.value}</strong>
                  <small>kcal / day</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
