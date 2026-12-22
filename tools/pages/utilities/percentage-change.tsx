'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Percentage Change: increase/decrease between two values, with direction (T5). */
export default function PercentageChangePage({ locale }: PageProps) {
  const tool = useTool('percentage-change');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const first = lines[0] ?? '';
  const pctText = first.includes(': ') ? first.slice(first.indexOf(': ') + 2) : '';
  const absText = (out.match(/absolute change: ([^\r\n]+)/)?.[1] ?? '').trim();
  const from = Number(tool.opts.from ?? 100);
  const to = Number(tool.text);
  const absNum = Number(absText);
  const direction = !Number.isFinite(absNum) || absNum === 0
    ? uiText(locale, '无变化', 'No change')
    : absNum > 0
      ? '↑ ' + uiText(locale, '增加', 'Increase')
      : '↓ ' + uiText(locale, '减少', 'Decrease');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : pctText ? 'ok' : undefined}>
        {tool.error ? tool.error : pctText ? from + ' → ' + tool.text + ' · ' + pctText : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '起始值与新值', 'From & to')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="from" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '新数值', 'New value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={Number.isFinite(from) && Number.isFinite(to) ? from + ' → ' + to : undefined}>
          {pctText ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '变化幅度', 'Percentage change')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{pctText}</strong>
                <small>({tool.text} − {from}) / |{from}|</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '绝对变化', 'Absolute change')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{absText || '—'}</strong>
                <small>{tool.text} − {from}</small>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '方向', 'Direction')}</span>
                <strong>{direction}</strong>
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
