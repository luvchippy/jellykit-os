'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Random Number Generator: draw a number in a range, with a short history (T5). */
export default function RandomNumberPage({ locale }: PageProps) {
  const tool = useTool('random-number');
  const c = wsCopy(locale);
  const [history, setHistory] = useState<string[]>([]);
  const started = useRef(false);
  useEffect(() => {
    if (!tool.spec || started.current) return;
    started.current = true;
    void tool.run();
  }, [tool.spec, tool.run]);
  useEffect(() => {
    const value = tool.result?.text;
    if (value !== undefined && value !== '') setHistory((prev) => [value, ...prev].slice(0, 12));
  }, [tool.result]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const min = Number(tool.opts.min ?? 1);
  const max = Number(tool.opts.max ?? 100);
  const badRange = Number.isFinite(min) && Number.isFinite(max) && min > max;
  const draw = () => { void tool.run(); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : badRange ? 'warn' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : badRange ? uiText(locale, '最小值不能大于最大值', 'Min cannot be greater than max') : out ? uiText(locale, '已生成随机数', 'Random number generated') : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '范围', 'Range')} meta={min + ' – ' + max}>
          <FieldGrid cols={2}>
            <FieldControl tool={tool} locale={locale} name="min" />
            <FieldControl tool={tool} locale={locale} name="max" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          <div className="tk-frame-canvas" style={{ background: 'var(--field)' }}>
            <strong className="mono" style={{ fontSize: 'clamp(42px, 9vw, 72px)', lineHeight: 1.05, letterSpacing: '-.03em' }}>{out || '—'}</strong>
            <span className="tk-note">{min} – {max}</span>
          </div>
          <div style={{ padding: 14 }}>
            <button className="btn btn-primary ws-btn-full" type="button" onClick={draw} disabled={tool.busy}>
              <Icon name="sparkles" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Generate again')}
            </button>
          </div>
          {history.length > 0 && (
            <div style={{ padding: '0 14px 14px' }}>
              <div className="ws-field-label" style={{ marginBottom: 8 }}>{uiText(locale, '最近结果', 'Recent draws')}</div>
              <div className="tk-actions-row">
                {history.map((value, index) => (
                  <span key={index} className="ws-mini-btn mono" style={{ cursor: 'default' }}>{value}</span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
