'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const RACES: { label: string; km: number }[] = [
  { label: '5 km', km: 5 },
  { label: '10 km', km: 10 },
  { label: 'half', km: 21.0975 },
  { label: 'full', km: 42.195 },
];

function formatRace(totalSeconds: number): string {
  const total = Math.round(totalSeconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? h + ':' + mm + ':' + ss : m + ':' + ss;
}

/** Running Pace Calculator: pace and speed tiles plus race predictions from the same pace (T5). */
export default function PaceCalculatorPage({ locale }: PageProps) {
  const tool = useTool('pace-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const paceLine = (lines[0] ?? '').replace(/^pace:\s*/, '');
  const speedLine = (lines[1] ?? '').replace(/^speed:\s*/, '');
  const paceMatch = paceLine.match(/^(\d+):(\d{2})/);
  const paceSeconds = paceMatch ? Number(paceMatch[1]) * 60 + Number(paceMatch[2]) : null;
  const km = Number(tool.text);
  const minutes = Number(tool.opts.minutes ?? 50);
  const valid = tool.text.trim() !== '' && Number.isFinite(km) && km > 0 && Number.isFinite(minutes) && minutes > 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : valid && out ? paceLine + ' · ' + speedLine : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '距离与用时', 'Distance & time')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '距离 (km)', 'Distance (km)')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="minutes" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {valid && out ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '配速', 'Pace')}</span>
                  <strong className="mono" style={{ fontSize: 28 }}>{paceLine || '—'}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '速度', 'Speed')}</span>
                  <strong className="mono" style={{ fontSize: 28 }}>{speedLine || '—'}</strong>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '比赛成绩预测', 'Race predictions')}</span>
                  <small>{uiText(locale, '按当前配速估算', 'Estimated at this pace')}</small>
                </div>
              </div>
              <div>
                {RACES.map((race) => (
                  <ResultRow
                    key={race.label}
                    label={race.label === 'half' ? uiText(locale, '半程马拉松', 'Half marathon') : race.label === 'full' ? uiText(locale, '全程马拉松', 'Marathon') : race.label}
                    value={paceSeconds === null ? '—' : formatRace(paceSeconds * race.km)}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
