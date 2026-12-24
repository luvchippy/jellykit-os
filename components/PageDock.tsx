'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { Icon } from './icons';
import { MessageBoard } from './MessageBoard';

const COPY: Record<string, { toTop: string; toBottom: string; note: string }> = {
  zh: { toTop: '回到顶部', toBottom: '回到底部', note: '留言板' },
  en: { toTop: 'Back to top', toBottom: 'Back to bottom', note: 'Message board' },
  ja: { toTop: 'トップへ戻る', toBottom: '一番下へ', note: '伝言板' },
  ko: { toTop: '맨 위로', toBottom: '맨 아래로', note: '게시판' },
  ru: { toTop: 'Наверх', toBottom: 'Вниз', note: 'Доска сообщений' },
};

/** Fixed bottom-right shortcuts: jump to top/bottom + a compact message-board button. */
export function PageDock({ locale }: { locale: Locale }) {
  const t = COPY[locale] ?? COPY.en;
  const [boardOpen, setBoardOpen] = useState(false);

  const jump = (target: 'top' | 'bottom') => {
    const container = document.querySelector<HTMLElement>('.scroll');
    if (container) container.scrollTo({ top: target === 'top' ? 0 : container.scrollHeight, behavior: 'smooth' });
    else window.scrollTo({ top: target === 'top' ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' });
  };

  return (
    <>
      <div className="page-dock">
        <button className="dock-btn" type="button" title={t.toTop} aria-label={t.toTop} onClick={() => jump('top')}>
          <Icon name="arrow-up" size={17} />
        </button>
        <button className="dock-btn" type="button" title={t.toBottom} aria-label={t.toBottom} onClick={() => jump('bottom')}>
          <Icon name="arrow-down" size={17} />
        </button>
        <button className="dock-btn dock-btn--note" type="button" title={t.note} aria-label={t.note} onClick={() => setBoardOpen(true)}>
          <Icon name="message" size={17} />
        </button>
      </div>
      {boardOpen && (
        <MessageBoard locale={locale} forceOpen overlayOnly onClose={() => setBoardOpen(false)} />
      )}
    </>
  );
}
