'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Phase = 'focus' | 'break' | 'long';

const LONG_BREAK_MIN = 15;

function secondsFor(phase: Phase, workMin: number, breakMin: number): number {
  if (phase === 'focus') return workMin * 60;
  if (phase === 'break') return breakMin * 60;
  return LONG_BREAK_MIN * 60;
}

function nextState(phase: Phase, round: number, rounds: number): { phase: Phase; round: number; done: boolean } {
  if (phase === 'focus') {
    return round >= rounds ? { phase: 'long', round, done: false } : { phase: 'break', round, done: false };
  }
  if (phase === 'break') return { phase: 'focus', round: Math.min(rounds, round + 1), done: false };
  return { phase: 'focus', round: 1, done: true };
}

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

/** Pomodoro Timer: focus / short break / long break rounds with a live countdown and chime (T5). */
export default function PomodoroTimerPage({ locale }: PageProps) {
  const tool = useTool('pomodoro-timer');
  const c = wsCopy(locale);
  const ready = Boolean(tool.spec);
  const work = Math.max(1, Number(tool.opts.work ?? 25) || 25);
  const brk = Math.max(1, Number(tool.opts['break'] ?? 5) || 5);
  const rounds = Math.max(1, Math.min(12, Math.floor(Number(tool.opts.rounds ?? 4) || 4)));
  const [phase, setPhase] = useState<Phase>('focus');
  const [round, setRound] = useState(1);
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const endAtRef = useRef(0);

  useEffect(() => {
    if (!ready) return;
    setRunning(false);
    setPhase('focus');
    setRound(1);
    setDone(false);
    setRemaining(work * 60);
  }, [ready, work, brk, rounds]);

  useEffect(() => {
    if (!running) return;
    let id = 0;
    const finish = () => {
      window.clearInterval(id);
      setRunning(false);
      beep();
      const next = nextState(phase, round, rounds);
      setPhase(next.phase);
      setRound(next.round);
      setDone(next.done);
      setRemaining(secondsFor(next.phase, work, brk));
    };
    const tick = () => {
      const left = Math.max(0, (endAtRef.current - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) finish();
    };
    id = window.setInterval(tick, 200);
    tick();
    return () => window.clearInterval(id);
  }, [running, phase, round, rounds, work, brk]);

  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const duration = secondsFor(phase, work, brk);
  const progress = duration > 0 ? Math.max(0, Math.min(100, (1 - remaining / duration) * 100)) : 0;
  const phaseLabel = phase === 'focus'
    ? uiText(locale, '专注', 'Focus')
    : phase === 'break'
      ? uiText(locale, '短休息', 'Short break')
      : uiText(locale, '长休息', 'Long break');

  const start = () => {
    if (running) return;
    const left = remaining <= 0 ? duration : remaining;
    if (left <= 0) return;
    endAtRef.current = Date.now() + left * 1000;
    setDone(false);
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
    setPhase('focus');
    setRound(1);
    setDone(false);
    setRemaining(work * 60);
  };
  const skip = () => {
    setRunning(false);
    const next = nextState(phase, round, rounds);
    setPhase(next.phase);
    setRound(next.round);
    setDone(next.done);
    setRemaining(secondsFor(next.phase, work, brk));
  };
  const fresh = phase === 'focus' && round === 1 && remaining === work * 60 && !done;
  const startLabel = remaining > 0 && remaining < duration && !running ? uiText(locale, '继续', 'Resume') : uiText(locale, '开始', 'Start');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={running || done ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : done
            ? uiText(locale, '全部完成！', 'All rounds complete!')
            : phaseLabel + ' · ' + uiText(locale, '第 ', 'Round ') + round + ' / ' + rounds + (running ? ' · ' + uiText(locale, '进行中…', 'Running…') : '')}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '番茄钟', 'Pomodoro timer')}
          meta={phaseLabel + ' · ' + round + '/' + rounds}
          tools={(
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={reset}>
              <Icon name="close" size={15} />
            </button>
          )}
        >
          <FieldGrid cols={3}>
            <FieldControl tool={tool} locale={locale} name="work" />
            <FieldControl tool={tool} locale={locale} name="break" />
            <FieldControl tool={tool} locale={locale} name="rounds" />
          </FieldGrid>
          <div className="tk-time" aria-live="polite">{formatClock(remaining)}</div>
          <div style={{ padding: '0 16px' }}>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--edge)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: progress + '%', background: 'var(--accent)', transition: 'width .2s linear' }} />
            </div>
            <p className="tk-note tk-center-text" style={{ marginTop: 10 }}>
              {phase === 'long'
                ? uiText(locale, '长休息 15 分钟，之后开始新一轮', 'Long break 15 min, then a fresh set')
                : phase === 'break'
                  ? uiText(locale, '短休息一下，然后继续下一轮专注', 'Short break, then the next focus round')
                  : uiText(locale, '专注时间，保持节奏', 'Focus time — stay with it')}
            </p>
          </div>
          <div className="tk-actions-row" style={{ justifyContent: 'center', padding: '14px 16px 18px' }}>
            {running ? (
              <button className="btn" type="button" onClick={pause}>{uiText(locale, '暂停', 'Pause')}</button>
            ) : (
              <button className="btn btn-primary" type="button" onClick={start}>
                <Icon name="play" size={14} />{startLabel}
              </button>
            )}
            <button className="btn" type="button" onClick={skip} disabled={done}>{uiText(locale, '跳过', 'Skip')}</button>
            <button className="btn" type="button" onClick={reset} disabled={!running && fresh}>{c.reset}</button>
          </div>
        </Card>
        <Card title={uiText(locale, '计划', 'Schedule')} meta={rounds + ' × ' + (work + brk) + ' + ' + LONG_BREAK_MIN + ' min'}>
          {out ? <ResultPre>{out}</ResultPre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
