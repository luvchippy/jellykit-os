'use client';

import { useMemo, useState } from 'react';
import { copyText } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

export function JsonFormatter({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [input, setInput] = useState('{"hello":"world","tools":548,"local":true}');
  const [indent, setIndent] = useState(2);

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(input) };
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : String(e) };
    }
  }, [input]);

  const output = parsed.ok ? JSON.stringify(parsed.value, null, indent) : '';
  const minified = parsed.ok ? JSON.stringify(parsed.value) : '';

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="grid-2">
        <div className="field">
          <span>{zh ? '输入 JSON' : 'Input JSON'}</span>
          <textarea className="textarea" rows={14} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row">
            {[2, 4].map((n) => (
              <button key={n} type="button" className={'btn' + (indent === n ? ' btn-primary' : '')} onClick={() => setIndent(n)}>{n} spaces</button>
            ))}
            <button className="btn" type="button" onClick={() => setInput(minified)}>{zh ? '压缩' : 'Minify'}</button>
            <button className="btn" type="button" onClick={() => copyText(output)}>{zh ? '复制' : 'Copy'}</button>
          </div>
          <div className={'notice' + (parsed.ok ? '' : ' ')} data-tone={parsed.ok ? undefined : 'error'}>
            {parsed.ok ? (zh ? 'JSON 有效' : 'Valid JSON') : parsed.message}
          </div>
          <textarea className="textarea" rows={11} readOnly value={parsed.ok ? output : ''} />
        </div>
      </div>
    </div>
  );
}
