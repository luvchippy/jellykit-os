'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const num = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/** px to rem: a compact calculator with preset pixel sizes and a reading-style result card (T5). */
export default function PxToRemPage({ locale }: PageProps) {
  const tool = useTool('px-to-rem');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const px = num(tool.text, 0);
  const root = num(tool.opts.root, 16) || 16;
  const rem = out.split(/\r?\n/)[0] ?? '';
  const backRaw = out.match(/\(back: ([^)]+)\)/)?.[1] ?? '';
  const back = backRaw && !/NaN/.test(backRaw) ? backRaw : (out ? px + 'px' : '');
  const em = out ? (px / root).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + 'em' : '—';
  const shownOut = out ? out.replace(/NaNpx/g, px + 'px') : '';
  const hasValue = tool.text.trim() !== '' && Number.isFinite(Number(tool.text));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? px + 'px = ' + rem + ' (' + root + 'px root)' : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '换算', 'Convert')} meta={specText(locale, 'Root font size') + ' · ' + root + 'px'}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '像素 (px)', 'Pixels (px)')}</span>
              <input
                className="ws-input"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="16"
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="root" />
          </FieldGrid>
          <div className="tk-toolbar" style={{ padding: '0 16px 16px', gap: 6 }}>
            {[1, 8, 12, 16, 24, 32, 48].map((value) => (
              <button key={value} className="chip-btn" type="button" data-active={px === value} onClick={() => tool.setText(String(value))}>{value}px</button>
            ))}
          </div>
        </Card>
        <Card title={c.result} meta={out ? px + 'px → ' + rem : undefined}>
          {out ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile">
                  <span>px</span>
                  <strong>{hasValue ? px : '—'}</strong>
                  <small>{uiText(locale, '像素', 'pixels')}</small>
                </div>
                <div className="tk-result-tile">
                  <span>rem</span>
                  <strong>{rem || '—'}</strong>
                  <small>1rem = {root}px</small>
                </div>
                <div className="tk-result-tile">
                  <span>em</span>
                  <strong>{em}</strong>
                  <small>{uiText(locale, '以根字号为基准', 'relative to root size')}</small>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '反向换算', 'Back to px')}</span>
                  <strong>{back || '—'}</strong>
                  <small>{rem} × {root}px</small>
                </div>
              </div>
              <ResultPre>{shownOut}</ResultPre>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
