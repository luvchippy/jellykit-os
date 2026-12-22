'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseTarget(value: string): number | null {
  const v = value.trim();
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function partsOf(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor(Math.abs(ms) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** Countdown: live timer to a target date with pause / resume / reset (T5). */
export default function CountdownTimerPage({ locale }: PageProps) {
  const tool = useTool('countdown-timer');
  const c = wsCopy(locale);
  const targetMs = useMemo(() => parseTarget(tool.text), [tool.text]);
  const [now, setNow] = useState<number | null>(null);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [pausedRemaining, setPausedRemaining] = useState<number | null>(null);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  useEffect(() => {
    setEndAt(targetMs);
    setPausedRemaining(null);
    setRunning(true);
    setNow(Date.now());
  }, [targetMs]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [running]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const ready = targetMs !== null && now !== null && endAt !== null;
  const diff = ready ? (running ? endAt - now : (pausedRemaining ?? 0)) : 0;
  const past = diff < 0;
  const p = partsOf(diff);
  const clock = p.days > 0
    ? p.days + 'd ' + pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds)
    : pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds);
  const lang = locale === 'zh' ? 'zh-CN' : locale;
  const targetLabel = targetMs !== null
    ? new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(targetMs))
    : '';
  const pause = () => {
    if (!running || !ready) return;
    setPausedRemaining(endAt - Date.now());
    setRunning(false);
    setNow(Date.now());
  };
  const start = () => {
    if (!ready) return;
    if (pausedRemaining !== null) setEndAt(Date.now() + pausedRemaining);
    setPausedRemaining(null);
    setRunning(true);
    setNow(Date.now());
  };
  const reset = () => {
    tool.reset();
    setEndAt(targetMs);
    setPausedRemaining(null);
    setRunning(true);
    setNow(Date.now());
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={!ready ? undefined : past ? 'warn' : 'ok'}>
        {tool.error ? tool.error : !ready ? c.inputPlaceholder : (past ? uiText(locale, '已过去', 'Elapsed since') : uiText(locale, '距离目标还有', 'Time left until')) + ' ' + clock}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '目标日期', 'Target date')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '目标日期', 'Target date')}</span>
              <input
                className="ws-input"
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(tool.text) ? tool.text : ''}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          {ready ? (
            <>
              <div className="tk-time" style={{ paddingBottom: 8 }}>{clock}</div>
              <p className="tk-center-text tk-note" style={{ paddingBottom: 14 }}>
                {(past ? uiText(locale, '已过去', 'Elapsed since') : uiText(locale, '距离目标还有', 'Time left until')) + ' · ' + targetLabel}
              </p>
              <div className="tk-actions-row" style={{ justifyContent: 'center', paddingBottom: 16 }}>
                {running ? (
                  <button className="btn" type="button" onClick={pause}>{uiText(locale, '暂停', 'Pause')}</button>
                ) : (
                  <button className="btn btn-primary" type="button" onClick={start}>
                    <Icon name="play" size={14} />{pausedRemaining !== null ? uiText(locale, '继续', 'Resume') : uiText(locale, '开始', 'Start')}
                  </button>
                )}
                <button className="btn" type="button" onClick={reset}>{c.reset}</button>
              </div>
              <div style={{ borderTop: '1px solid var(--edge)' }}>
                <ResultRow label={uiText(locale, '目标时间', 'Target')} value={targetLabel} mono={false} />
                <ResultRow label={uiText(locale, '引擎文本', 'Engine text')} value={out || '—'} />
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '选择一个有效的目标日期。', 'Choose a valid target date.')}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
