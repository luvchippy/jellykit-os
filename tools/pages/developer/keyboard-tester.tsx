'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface KeyEventInfo {
  id: number;
  key: string;
  code: string;
  keyCode: number;
  which: number;
  location: number;
  repeat: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  combo: string;
  time: string;
}

function locationLabel(location: number, locale: Locale): string {
  if (location === 1) return uiText(locale, '左侧', 'Left');
  if (location === 2) return uiText(locale, '右侧', 'Right');
  if (location === 3) return uiText(locale, '数字键盘', 'Numpad');
  return uiText(locale, '标准', 'Standard');
}

function comboOf(event: KeyboardEvent): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (event.metaKey) parts.push('Meta');
  const key = event.key === ' ' ? 'Space' : event.key;
  if (!['Control', 'Alt', 'Shift', 'Meta'].includes(key)) parts.push(key);
  return parts.join(' + ') || key;
}

/** Keyboard Inspector: live keydown capture with key/code/modifiers and history (T5). */
export default function KeyboardTesterPage({ locale }: PageProps) {
  const tool = useTool('keyboard-tester', { auto: false });
  const c = wsCopy(locale);
  const [last, setLast] = useState<KeyEventInfo | null>(null);
  const [history, setHistory] = useState<KeyEventInfo[]>([]);
  const [pressed, setPressed] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const counter = useRef(0);

  useEffect(() => {
    if (!tool.spec) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() ?? '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a' || target?.isContentEditable) return;
      const info: KeyEventInfo = {
        id: ++counter.current,
        key: event.key,
        code: event.code,
        keyCode: event.keyCode,
        which: event.which,
        location: event.location,
        repeat: event.repeat,
        ctrl: event.ctrlKey,
        alt: event.altKey,
        shift: event.shiftKey,
        meta: event.metaKey,
        combo: comboOf(event),
        time: new Date().toLocaleTimeString(),
      };
      setLast(info);
      setHistory((prev) => [info, ...prev].slice(0, 24));
      setPressed((prev) => (prev.includes(event.code) ? prev : [...prev, event.code]));
      const isFunctionKey = /^F\d{1,2}$/.test(event.key);
      if (!event.ctrlKey && !event.metaKey && !event.altKey && !isFunctionKey) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      setPressed((prev) => prev.filter((code) => code !== event.code));
    };
    const onBlur = () => setPressed([]);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [tool.spec]);

  const copyLast = async () => {
    if (!last) return;
    const ok = await copyText(JSON.stringify(last, null, 2));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const clearAll = () => {
    setLast(null);
    setHistory([]);
    setPressed([]);
  };

  if (!tool.spec) return <ToolLoading />;
  const mods: [string, boolean][] = last
    ? [['Ctrl', last.ctrl], ['Alt', last.alt], ['Shift', last.shift], ['Meta', last.meta]]
    : [['Ctrl', false], ['Alt', false], ['Shift', false], ['Meta', false]];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!last && history.length === 0} onClick={clearAll}>
          <Icon name="trash" size={14} />{uiText(locale, '清空记录', 'Clear history')}
        </button>
        <button className="ws-act ws-act-copy" type="button" disabled={!last} onClick={() => void copyLast()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : uiText(locale, '复制事件', 'Copy event')}
        </button>
      </ToolActions>
      <ToolStatus tone={last ? 'ok' : undefined}>
        {last ? last.combo + ' · ' + last.code : uiText(locale, '按下任意键开始检测', 'Press any key to start')}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '按键检测', 'Key inspector')}
          meta={pressed.length ? pressed.join(' + ') : undefined}
          tools={last ? (
            <button className="ws-icon-btn" type="button" title={uiText(locale, '清空记录', 'Clear history')} aria-label={uiText(locale, '清空记录', 'Clear history')} onClick={clearAll}>
              <Icon name="trash" size={15} />
            </button>
          ) : undefined}
        >
          {last ? (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid">
                  <div className="tk-result-tile tk-result-tile--wide">
                    <span>{uiText(locale, '按键', 'Key')}</span>
                    <strong className="mono" style={{ fontSize: 28 }}>{last.key === ' ' ? 'Space' : last.key}</strong>
                    <small>{last.combo}</small>
                  </div>
                  <div className="tk-result-tile"><span>event.key</span><strong className="mono" style={{ fontSize: 16 }}>{last.key}</strong></div>
                  <div className="tk-result-tile"><span>event.code</span><strong className="mono" style={{ fontSize: 16 }}>{last.code}</strong></div>
                  <div className="tk-result-tile"><span>keyCode</span><strong className="mono" style={{ fontSize: 16 }}>{last.keyCode}</strong></div>
                  <div className="tk-result-tile"><span>which</span><strong className="mono" style={{ fontSize: 16 }}>{last.which}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, '位置', 'Location')}</span><strong style={{ fontSize: 16 }}>{locationLabel(last.location, locale)}</strong></div>
                  <div className="tk-result-tile"><span>repeat</span><strong style={{ fontSize: 16 }}>{last.repeat ? 'true' : 'false'}</strong></div>
                </div>
              </div>
              <div style={{ padding: '0 16px 16px' }}>
                <div className="tk-toolbar" style={{ gap: 8 }}>
                  {mods.map(([label, on]) => (
                    <span
                      key={label}
                      className="ws-mini-btn mono"
                      style={{
                        opacity: on ? 1 : 0.45,
                        borderColor: on ? 'var(--accent)' : undefined,
                        color: on ? 'var(--accent)' : undefined,
                      }}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '在此页面按下任意键，查看 key、code 和修饰键。', 'Press any key on this page to inspect its key, code and modifiers.')}</div>
          )}
        </Card>
        <Card title={uiText(locale, '已按住的键', 'Keys held')} meta={pressed.length ? String(pressed.length) : undefined}>
          {pressed.length ? (
            <div className="tk-toolbar" style={{ padding: 16, gap: 8, flexWrap: 'wrap' }}>
              {pressed.map((code) => <span key={code} className="ws-mini-btn mono">{code}</span>)}
            </div>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '没有按住的键', 'No keys held')}</div>
          )}
        </Card>
        {history.length ? (
          <Card title={uiText(locale, '最近事件', 'Recent events')} meta={history.length + ' / 24'}>
            <div style={{ maxHeight: 300, overflow: 'auto' }}>
              {history.map((item) => (
                <div key={item.id} className="tk-result-row">
                  <span className="mono">{item.combo}</span>
                  <strong className="mono" style={{ fontSize: 12 }}>{item.code} · {item.keyCode} · {item.time}</strong>
                </div>
              ))}
            </div>
          </Card>
        ) : null}
      </Center>
    </>
  );
}
