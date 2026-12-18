'use client';

import { useEffect, useRef, useState } from 'react';

export interface LocalCopy {
  label: string;
  title: string;
  body: string;
  points: string[];
  foot: string;
}

/**
 * The "local" pill used to be decoration. It is the site's core promise, so
 * it is now a disclosure: click it and it explains what never leaves the
 * browser, instead of leaving the visitor to guess.
 */
export function LocalBadge({ copy }: { copy: LocalCopy }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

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
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="wrap-pop" ref={wrap}>
      <button
        className="local-badge"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <i />{copy.label}
      </button>
      {open && (
        <div className="pop local-pop" role="dialog" aria-label={copy.title}>
          <h4>{copy.title}</h4>
          <p>{copy.body}</p>
          <ul>
            {copy.points.map((point) => (
              <li key={point}><i>✓</i><span>{point}</span></li>
            ))}
          </ul>
          <div className="local-foot">{copy.foot}</div>
        </div>
      )}
    </div>
  );
}
