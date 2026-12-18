import { notFound } from 'next/navigation';
import { ShellClient } from '@/components/ShellClient';
import { HomePageView } from '@/components/HomePageView';
import { CategoryPageView } from '@/components/CategoryPageView';
import { CATEGORIES, CATEGORY_MAP } from '@/lib/categories';
import { DICT, LOCALE_CODES, isLocale, localeMeta } from '@/lib/i18n';
import type { CategoryId } from '@/lib/registry';

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...LOCALE_CODES.filter((code) => code !== 'en').map((code) => ({ slug: code })),
    ...CATEGORIES.map((cat) => ({ slug: cat.id })),
  ];
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (isLocale(slug)) {
    const locale = slug;
    const t = DICT[locale] ?? DICT.en;
    return (
      <ShellClient locale={locale} crumb={t.nav.home} home={'/' + locale + '/'}>
        <HomePageView locale={locale} />
      </ShellClient>
    );
  }

  const meta = CATEGORY_MAP.get(slug as CategoryId);
  if (!meta) notFound();
  const t = DICT.en;
  return (
    <ShellClient locale="en" crumb={meta!.name.en} home="/">
      <CategoryPageView cat={slug as CategoryId} locale="en" />
    </ShellClient>
  );
}
