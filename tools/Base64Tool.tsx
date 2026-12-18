'use client';

import { useState } from 'react';
import { copyText } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

export function Base64Tool({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  let output = '';
  try {
    output = mode === 'encode'
      ? btoa(String.fromCharCode(...new TextEncoder().encode(input)))
      : new TextDecoder().decode(Uint8Array.from(atob(input.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  } catch (e) {
    if (!error) setTimeout(() => setError(''), 0);
    output = '';
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="row">
        <button type="button" className={'btn' + (mode === 'encode' ? ' btn-primary' : '')} onClick={() => setMode('encode')}>{zh ? '编码' : 'Encode'}</button>
        <button type="button" className={'btn' + (mode === 'decode' ? ' btn-primary' : '')} onClick={() => setMode('decode')}>{zh ? '解码' : 'Decode'}</button>
      </div>
      <div className="field">
        <span>{mode === 'encode' ? (zh ? '纯文本' : 'Plain text') : 'Base64'}</span>
        <textarea className="textarea" rows={8} value={input} onChange={(e) => { setInput(e.target.value); setError(''); }} spellCheck={false} />
      </div>
      <div className="field">
        <span>{mode === 'encode' ? 'Base64' : (zh ? '解码结果' : 'Decoded')}</span>
        <textarea className="textarea" rows={8} readOnly value={output} />
      </div>
      <div className="row">
        <button className="btn" type="button" disabled={!output} onClick={() => copyText(output)}>{zh ? '复制结果' : 'Copy output'}</button>
        {!output && input && <span className="hint">{zh ? '输入无法解析' : 'Cannot decode that input'}</span>}
      </div>
    </div>
  );
}
