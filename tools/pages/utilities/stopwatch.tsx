'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const pad = (n: number, length = 2) => String(n).padStart(length, '0');

function formatTime(ms: number): string {
  const safe = Math.max(0, ms);
  const centis = Math.floor(safe / 10) % 100;
  const seconds = Math.floor(safe / 1000) % 60;
  const minutes = Math.floor(safe / 60000) % 60;
  const hours = Math.floor(safe / 3600000);
  return (hours > 0 ? hours + ':' : '') + pad(minutes) + ':' + pad(seconds) + '.' + pad(centis);
}

interface Lap { index: number; lap: number; total: number }

/** Stopwatch: real high-resolution timer with lap splits (T5). */
export default function StopwatchPage({ locale }: PageProps) {
  const tool = useTool('stopwatch');
  const c = wsCopy(locale);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Lap[]>([]);
  const baseRef = useRef(0);
  const startRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    let alive = true;
    startRef.current = performance.now();
    const tick = () => {
      if (!alive) return;
      setElapsed(baseRef.current + (performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      alive = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [running]);

  if (!tool.spec) return <ToolLoading />;

  const start = () => {
    if (running) return;
    startRef.current = performance.now();
    setRunning(true);
  };
  const pause = () => {
    if (!running) return;
    const now = baseRef.current + (performance.now() - startRef.current);
    baseRef.current = now;
    setElapsed(now);
    setRunning(false);
  };
  const reset = () => {
    baseRef.current = 0;
    setElapsed(0);
    setRunning(false);
    setLaps([]);
  };
  const lap = () => {
    const now = baseRef.current + (running ? performance.now() - startRef.current : 0);
    if (now <= 0) return;
    setLaps((prev) => {
      const lastTotal = prev[0]?.total ?? 0;
      return [{ index: prev.length + 1, lap: now - lastTotal, total: now }, ...prev];
    });
  };
  const current = baseRef.current + (running ? performance.now() - startRef.current : 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false} />
      <ToolStatus tone={running || elapsed > 0 ? 'ok' : undefined}>
        {running ? uiText(locale, '计时中', 'Running') + ' · ' + formatTime(current) : elapsed > 0 ? uiText(locale, '已暂停', 'Paused') + ' · ' + formatTime(elapsed) : uiText(locale, '就绪', 'Ready')}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '秒表', 'Stopwatch')} meta={running ? uiText(locale, '计时中', 'Running') : uiText(locale, '就绪', 'Ready')}>
          <div className="tk-time" aria-live="off">{formatTime(elapsed)}</div>
          <div className="tk-actions-row" style={{ justifyContent: 'center', padding: '0 16px 16px' }}>
            {running ? (
              <button className="btn btn-primary" type="button" onClick={pause}><Icon name="clock" size={14} />{uiText(locale, '暂停', 'Pause')}</button>
            ) : (
              <button className="btn btn-primary" type="button" onClick={start}><Icon name="play" size={14} />{elapsed > 0 ? uiText(locale, '继续', 'Resume') : uiText(locale, '开始', 'Start')}</button>
            )}
            <button className="btn" type="button" onClick={lap} disabled={!running && elapsed === 0}><Icon name="plus" size={14} />{uiText(locale, '分圈', 'Lap')}</button>
            <button className="btn" type="button" onClick={reset} disabled={elapsed === 0 && laps.length === 0}><Icon name="trash" size={14} />{c.reset}</button>
          </div>
        </Card>
        <Card title={uiText(locale, '分圈记录', 'Laps')} meta={laps.length > 0 ? String(laps.length) : undefined}>
          {laps.length === 0 ? (
            <div className="tk-empty-hint">{uiText(locale, '开始计时后点击“分圈”记录每圈用时', 'Press Lap while running to record each split')}</div>
          ) : laps.map((item) => (
            <div key={item.index} className="tk-result-row">
              <span>{uiText(locale, '第', 'Lap')} {item.index}</span>
              <strong className="mono">{formatTime(item.lap)} · {formatTime(item.total)}</strong>
            </div>
          ))}
        </Card>
      </Center>
    </>
  );
}
