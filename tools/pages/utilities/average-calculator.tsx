'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Average Calculator: a list of numbers in, count / sum / average / min / max out (T5). */
export default function AverageCalculatorPage({ locale }: PageProps) {
  const tool = useTool('average-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const count = readValue(out, 'count');
  const sum = readValue(out, 'sum');
  const average = readValue(out, 'average');
  const min = readValue(out, 'min');
  const max = readValue(out, 'max');
  const hasResult = Boolean(count);
  const tiles = [
    { label: uiText(locale, '个数', 'Count'), value: count },
    { label: uiText(locale, '总和', 'Sum'), value: sum },
    { label: uiText(locale, '平均数', 'Average'), value: average },
    { label: uiText(locale, '最小值', 'Min'), value: min },
    { label: uiText(locale, '最大值', 'Max'), value: max },
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? uiText(locale, '个数', 'Count') + ': ' + count + ' · ' + uiText(locale, '平均数', 'Average') + ': ' + average : (out || c.inputPlaceholder)}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '数字列表', 'Numbers')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '数字列表（逗号或空格分隔）', 'Numbers (comma or space separated)')}</span>
              <textarea
                className="ws-input ws-input-area"
                rows={4}
                placeholder="4, 8, 15, 16, 23, 42"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '平均数', 'Average')}</span>
                <strong className="mono">{average}</strong>
              </div>
              {tiles.filter((tile) => tile.label !== uiText(locale, '平均数', 'Average')).map((tile) => (
                <div className="tk-result-tile" key={tile.label}>
                  <span>{tile.label}</span>
                  <strong className="mono">{tile.value}</strong>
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
