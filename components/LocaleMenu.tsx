'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LOCALES, LOCALE_CODES, type Locale } from '@/lib/i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from './icons';

const LOCALE_KEY = 'jk-locale';

/**
 * Keeps the visitor's language choice in the URL, not only in storage:
 * switching rewrites the current path into the target locale so the whole
 * site (not just the home page) stays in that language afterwards.
 *
 * Tool pages only exist for en and zh - the other locales fall back to the
 * tool's category page instead of a 404.
 */
export function localizePath(pathname: string, code: string): string {
  const segments = pathname.split('/').filter(Boolean);
  const known = new Set(LOCALE_CODES);
  let rest = segments;
  if (segments.length > 0 && known.has(segments[0]) && segments[0] !== 'en') {
    rest = segments.slice(1);
  }
  const prefix = code === 'en' ? '' : '/' + code;
  if (rest.length === 0) return prefix + '/';
  if (rest[0] === 'tools' && rest[1]) {
    if (code !== 'en' && code !== 'zh') {
      const category = TOOL_MAP.get(rest[1])?.category;
      if (category) return `/${code}/${category}/`;
      return `/${code}/`;
    }
    return `${prefix}/tools/${rest[1]}/`;
  }
  return `${prefix}/${rest.join('/')}/`;
}

function rememberLocale(code: string) {
  try {
    window.localStorage.setItem(LOCALE_KEY, code);
    document.cookie = `${LOCALE_KEY}=${code}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // storage blocked: the URL itself still carries the choice
  }
}

export function LocaleMenu({
  current,
  label,
  searchLabel,
  emptyLabel,
}: {
  current: Locale;
  label: string;
  searchLabel: string;
  emptyLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    input.current?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const needle = query.trim().toLowerCase();
  const options = needle
    ? LOCALES.filter(
        (item) =>
          item.label.toLowerCase().includes(needle) ||
          item.code.includes(needle) ||
          item.htmlLang.toLowerCase().startsWith(needle),
      )
    : LOCALES;

  const choose = (code: string) => {
    rememberLocale(code);
    setOpen(false);
    setQuery('');
    if (code === current) return;
    router.push(localizePath(window.location.pathname, code));
  };

  return (
    <div className="wrap-pop" ref={wrap}>
      <button
        className="locale-btn"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="languages" size={14} />
        <span>{label}</span>
        <Icon name="chevron" size={13} />
      </button>
      {open && (
        <div className="pop locale-pop" role="listbox" aria-label={label}>
          <input
            ref={input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchLabel}
            aria-label={searchLabel}
          />
          <div className="locale-list">
            {options.length === 0 && <div className="locale-empty">{emptyLabel}</div>}
            {options.map((item) => (
              <button
                key={item.code}
                className="locale-item"
                type="button"
                role="option"
                aria-selected={item.code === current}
                data-active={item.code === current}
                onClick={() => choose(item.code)}
              >
                <span>{item.label}</span>
                <span className="code">{item.code}</span>
                {item.code === current && <Icon name="check" size={13} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
