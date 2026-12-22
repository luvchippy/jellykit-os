'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function formatClock(totalSeconds: number): string {
  const total = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
}

function beep(): void {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    void ctx.resume();
    for (let i = 0; i < 3; i++) {
      const start = ctx.currentTime + i * 0.35;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    }
    window.setTimeout(() => { void ctx.close(); }, 1600);
  } catch {
    /* audio is optional */
  }
}

/** Countdown Timer: real browser countdown with start / pause / reset and a beep at zero (T5). */
export default function TimerPage({ locale }: PageProps) {
  const tool = useTool('timer');
  const c = wsCopy(locale);
  const minutes = Math.max(0, Number(tool.text) || 0);
  const duration = Math.max(0, Math.round(minutes * 60));
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const endAtRef = useRef(0);
  const durationRef = useRef(0);

  durationRef.current = duration;

  useEffect(() => {
    setRemaining(duration);
    setFinished(false);
  }, [duration]);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const left = Math.max(0, (endAtRef.current - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(id);
        setRunning(false);
        setRemaining(0);
        setFinished(true);
        beep();
      }
    };
    const id = window.setInterval(tick, 200);
    tick();
    return () => window.clearInterval(id);
  }, [running]);

  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const start = () => {
    if (running) return;
    const left = remaining <= 0 || finished ? duration : remaining;
    if (left <= 0) return;
    endAtRef.current = Date.now() + left * 1000;
    setFinished(false);
    setRemaining(left);
    setRunning(true);
  };
  const pause = () => {
    if (!running) return;
    setRemaining(Math.max(0, (endAtRef.current - Date.now()) / 1000));
    setRunning(false);
  };
  const reset = () => {
    setRunning(false);
    setFinished(false);
    setRemaining(durationRef.current);
  };
  const total = duration || 1;
  const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
  const startLabel = finished || remaining <= 0
    ? uiText(locale, '重新开始', 'Restart')
    : remaining < duration && !running
      ? uiText(locale, '继续', 'Resume')
      : uiText(locale, '开始', 'Start');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={finished ? 'ok' : tool.error ? 'error' : running || out ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : finished
            ? uiText(locale, '时间到！', "Time's up!")
            : running
              ? uiText(locale, '倒计时中…', 'Counting down…')
              : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '倒计时器', 'Countdown timer')}>
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '分钟', 'Minutes')}</span>
              <input className="ws-input" type="number" min={0} step={0.5} value={tool.text} disabled={running} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '可输入小数分钟，例如 0.5 = 30 秒', 'Decimals allowed, e.g. 0.5 = 30 seconds')}</small>
            </label>
          </div>
          <div className="tk-time" aria-live="polite">{formatClock(remaining)}</div>
          <div style={{ padding: '0 16px' }}>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--edge)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: pct + '%', background: 'var(--accent)', transition: 'width .2s linear' }} />
            </div>
            <p className="tk-note tk-center-text" style={{ marginTop: 10 }}>{out || c.emptyResultBody}</p>
          </div>
          <div className="tk-actions-row" style={{ justifyContent: 'center', padding: '14px 16px 18px' }}>
            {running ? (
              <button className="btn" type="button" onClick={pause}>{uiText(locale, '暂停', 'Pause')}</button>
            ) : (
              <button className="btn btn-primary" type="button" onClick={start} disabled={duration <= 0}>
                <Icon name="play" size={14} />{startLabel}
              </button>
            )}
            <button className="btn" type="button" onClick={reset} disabled={duration <= 0 || (!running && remaining === duration && !finished)}>
              {c.reset}
            </button>
          </div>
        </Card>
      </Center>
    </>
  );
}
