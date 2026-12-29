'use client';

import type { Locale } from '@/lib/i18n';
import { UsefulSitesView } from '@/components/UsefulSitesView';
import { ToolStatus } from '@/components/toolkit';
import { NAV_SITES } from '@/lib/nav-sites';

const COUNT_LABEL: Record<string, string> = {
  zh: '个网站 · 点击卡片即可跳转',
  en: 'sites · click a card to open it',
  ja: '件のサイト・カードをクリックして開く',
  ko: '개 사이트 · 카드를 클릭하면 열립니다',
  ru: 'сайтов · нажмите на карточку, чтобы открыть',
};

/** Navigation: a curated grid of useful website cards; each card links out. */
export default function UsefulSitesPage({ locale }: { locale: Locale }) {
  const label = COUNT_LABEL[locale] ?? COUNT_LABEL.en;
  return (
    <>
      <ToolStatus tone="ok">{NAV_SITES.length} {label}</ToolStatus>
      <div className="ws-main ws-main--scroll nav-workspace">
        <UsefulSitesView locale={locale} />
      </div>
    </>
  );
}
