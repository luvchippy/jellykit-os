'use client';

import { useEffect, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';

export function TimestampConverter({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const [value, setValue] = useState('');
  const [copied, setCopied] = useState('');
  const [tz, setTz] = useState('UTC');
  useEffect(() => {
    setValue(String(Math.floor(Date.now() / 1000)));
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  }, []);

  const num = Number(value.trim());
  const valid = value.trim() !== '' && Number.isFinite(num);
  const date = valid ? new Date(num > 1e12 ? num : num * 1000) : null;
  const ok = Boolean(date && !Number.isNaN(date.getTime()));
  const iso = ok ? date!.toISOString() : '';
  const local = ok ? date!.toLocaleString() : '';
  const utc = ok ? date!.toUTCString() : '';
  const relative = ok ? relativeTime(date!, locale) : '';

  const copy = async (text: string, key: string) => {
    await navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    window.setTimeout(() => setCopied(''), 1400);
  };

  const rows: [string, string, string][] = [
    ['ISO 8601', iso, 'iso'],
    [uiText(locale, '本地时间', 'Local time'), local, 'local'],
    ['UTC', utc, 'utc'],
    [uiText(locale, '相对现在', 'Relative'), relative, 'rel'],
  ];

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" onClick={() => setValue(String(Math.floor(Date.now() / 1000)))}>{uiText(locale, '现在', 'Now')}</button>
        <button className="ws-act ws-act-copy" type="button" disabled={!ok} onClick={() => copy(iso, 'iso')}><Icon name={copied === 'iso' ? 'check' : 'copy'} size={14} />{copied === 'iso' ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!ok} onClick={() => { if (ok) { const a = document.createElement('a'); a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(iso); a.download = 'timestamp.txt'; a.click(); } }}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={ok ? 'ok' : 'error'} aria-hidden />{ok ? iso : (uiText(locale, '请输入数字时间戳', 'Enter a numeric timestamp'))}</WorkspaceStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '时间戳（秒或毫秒）', 'Timestamp (seconds or ms)')}
            meta={`${value.length} ${c.chars}`}
            tools={value ? <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => setValue('')}><Icon name="trash" size={15} /></button> : undefined}
          >
            <textarea className="ws-textarea" aria-label="Unix timestamp" placeholder={uiText(locale, '例如 1700000000', 'e.g. 1700000000')} value={value} onChange={(e) => setValue(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel title={c.result} meta={ok ? (uiText(locale, '有效', 'Valid')) : undefined}>
            {ok ? (
              <div className="ws-keyvals">
                {rows.map(([label, val, key]) => (
                  <div className="ws-keyval" key={key}>
                    <div className="ws-keyval-head"><span>{label}</span><button type="button" className="ws-mini-btn" onClick={() => copy(val, key)}><Icon name={copied === key ? 'check' : 'copy'} size={12} />{copied === key ? c.copied : c.copy}</button></div>
                    <code>{val}</code>
                  </div>
                ))}
              </div>
            ) : (
              <WsEmpty icon="clock" title={value.trim() ? (uiText(locale, '无法解析', 'Invalid value')) : c.emptyResultTitle} body={uiText(locale, '请输入 Unix 时间戳（秒或毫秒）。', 'Enter a Unix timestamp in seconds or milliseconds.')} />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" onClick={() => setValue(String(Math.floor(Date.now() / 1000)))}><Icon name="clock" size={14} />{uiText(locale, '使用当前时间', 'Use current time')}</button>
          <button className="btn ws-btn-full" type="button" disabled={!ok} onClick={() => copy(iso, 'iso')}><Icon name="copy" size={14} />{uiText(locale, '复制 ISO 时间', 'Copy ISO time')}</button>
        </WsSection>
        <WsSection title={uiText(locale, '时区', 'Time zone')}>
          <p className="ws-aside-hint">{tz} · {uiText(locale, '自动使用当前设备时区', 'uses this device’s time zone automatically')}</p>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">timestamp-converter</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}

function relativeTime(date: Date, locale: string): string {
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536e6], ['month', 2592e6], ['day', 864e5], ['hour', 36e5], ['minute', 6e4], ['second', 1e3]];
  try {
    const rtf = new Intl.RelativeTimeFormat(locale.startsWith('zh') ? 'zh-CN' : locale, { numeric: 'auto' });
    for (const [unit, ms] of units) {
      if (abs >= ms || unit === 'second') return rtf.format(Math.round(diff / ms), unit);
    }
  } catch { /* fall through */ }
  return date.toISOString();
}
