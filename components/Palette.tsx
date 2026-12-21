'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TOOLS } from '@/lib/registry';
import { CATEGORY_MAP, categoryName } from '@/lib/categories';
import { DICT, L2, type Locale } from '@/lib/i18n';
import { Icon } from './icons';

export function Palette({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = (DICT[locale] ?? DICT.en);
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const base = query
      ? TOOLS.filter((tool) =>
          tool.id.includes(query) ||
          tool.title[L2(locale)].toLowerCase().includes(query) ||
          tool.title.en.toLowerCase().includes(query))
      : TOOLS;
    return base.slice(0, 40);
  }, [q, locale]);

  useEffect(() => { setCursor(0); }, [q]);

  const go = (id: string) => {
    router.push(`${locale === 'en' ? '' : '/' + locale}/tools/${id}/`);
    onClose();
  };

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="palette card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <input
          ref={inputRef}
          value={q}
          placeholder={t.search.placeholder}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
            if (e.key === 'Enter' && results[cursor]) go(results[cursor].id);
            if (e.key === 'Escape') onClose();
          }}
        />
        <div className="palette-list">
          {results.length === 0 && <div className="palette-empty">{t.search.empty}</div>}
          {results.map((tool, i) => {
            const cat = CATEGORY_MAP.get(tool.category);
            return (
              <button
                type="button"
                key={tool.id}
                className="palette-item"
                data-active={i === cursor}
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(tool.id)}
              >
                <span
                  className="swatch"
                  style={{ background: cat?.color ?? 'var(--yellow)', width: 22, height: 22, borderRadius: 5, display: 'grid', placeItems: 'center', color: '#111', border: '1px solid var(--edge-strong)' }}
                >
                  <Icon name={cat?.icon ?? 'wrench'} size={12} strokeWidth={2.4} />
                </span>
                <span className="t">{tool.title[L2(locale)]}</span>
                <span className="c" style={{ marginInlineStart: 'auto' }}>{categoryName(cat!, locale)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
