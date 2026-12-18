'use client';

import { useState } from 'react';
import type { Locale } from '@/lib/i18n';

export function TimestampConverter({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [value, setValue] = useState(String(Math.floor(Date.now() / 1000)));

  const num = Number(value);
  const valid = Number.isFinite(num) && value.trim() !== '';
  const date = valid ? new Date(num > 1e12 ? num : num * 1000) : null;

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="field">
        <span>{zh ? 'Unix 时间戳（秒或毫秒）' : 'Unix timestamp (s or ms)'}</span>
        <input className="input" value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      {date && !Number.isNaN(date.getTime()) ? (
        <div className="card-flat" style={{ padding: 12, display: 'grid', gap: 6 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="hint">ISO</span><span className="mono">{date.toISOString()}</span></div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="hint">{zh ? '本地' : 'Local'}</span><span className="mono">{date.toLocaleString()}</span></div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="hint">UTC</span><span className="mono">{date.toUTCString()}</span></div>
        </div>
      ) : (
        <div className="notice" data-tone="error">{zh ? '请输入数字时间戳' : 'Enter a numeric timestamp'}</div>
      )}
      <button className="btn" type="button" onClick={() => setValue(String(Math.floor(Date.now() / 1000)))}>
        {zh ? '当前时间' : 'Now'}
      </button>
    </div>
  );
}
