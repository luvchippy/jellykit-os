'use client';

import { useState } from 'react';
import { copyText, formatBytes } from '@/lib/format';
import { DropZone } from '@/components/DropZone';
import type { Locale } from '@/lib/i18n';

const ALGOS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;

export function HashGenerator({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [algo, setAlgo] = useState<(typeof ALGOS)[number]>('SHA-256');
  const [input, setInput] = useState('');
  const [digest, setDigest] = useState('');

  const run = async (data: BufferSource) => {
    const buf = await crypto.subtle.digest(algo, data);
    setDigest(Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''));
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="row">
        {ALGOS.map((a) => (
          <button key={a} type="button" className={'btn' + (algo === a ? ' btn-primary' : '')} onClick={() => setAlgo(a)}>{a}</button>
        ))}
      </div>
      <div className="field">
        <span>{zh ? '文本' : 'Text'}</span>
        <textarea className="textarea" rows={4} value={input} onChange={(e) => setInput(e.target.value)} />
      </div>
      <div className="row">
        <button className="btn btn-primary" type="button" onClick={() => run(new TextEncoder().encode(input))}>{zh ? '计算哈希' : 'Hash text'}</button>
        <span className="hint">{zh ? '或直接拖入文件' : 'or drop a file'}</span>
      </div>
      <DropZone label={zh ? '拖入文件计算哈希' : 'Drop a file to hash it'} onFiles={async (files) => { const f = files[0]; if (f) { await run(await f.arrayBuffer()); } }} />
      {digest && (
        <div className="field">
          <span>{algo} · {formatBytes(digest.length / 2)}</span>
          <textarea className="textarea" rows={2} readOnly value={digest} />
          <button className="btn" type="button" onClick={() => copyText(digest)} style={{ justifySelf: 'start' }}>{zh ? '复制' : 'Copy'}</button>
        </div>
      )}
    </div>
  );
}
