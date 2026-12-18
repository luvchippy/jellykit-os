'use client';

import { useMemo, useState } from 'react';
import type { Locale } from '@/lib/i18n';

export function CharacterCounter({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    const chars = [...text].length;
    const noSpaces = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
    return { chars, noSpaces, words, lines, cjk };
  }, [text]);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <textarea className="textarea" rows={12} value={text} onChange={(e) => setText(e.target.value)} placeholder={zh ? '在这里粘贴文本…' : 'Paste text here…'} />
      <div className="row" style={{ gap: 8 }}>
        {[
          [zh ? '字符' : 'Characters', stats.chars],
          [zh ? '不含空格' : 'No spaces', stats.noSpaces],
          [zh ? '词' : 'Words', stats.words],
          [zh ? '行' : 'Lines', stats.lines],
          [zh ? '汉字' : 'CJK', stats.cjk],
        ].map(([label, value]) => (
          <div className="card-flat" key={String(label)} style={{ padding: '8px 12px', minWidth: 96 }}>
            <div className="label">{label}</div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
