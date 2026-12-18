import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ShellClient } from '@/components/ShellClient';
import { CategoryPageView } from '@/components/CategoryPageView';
import { ToolCard } from '@/components/ToolCard';
import { CATEGORIES, CATEGORY_MAP } from '@/lib/categories';
import { DICT, LOCALE_CODES, isLocale } from '@/lib/i18n';
import { toolsByCategory, TOOL_MAP } from '@/lib/registry';
import type { CategoryId } from '@/lib/registry';

export const dynamicParams = false;

const localeParams = LOCALE_CODES.filter((code) => code !== 'en');

export function generateStaticParams() {
  const params: { slug: string; sub: string }[] = [];
  for (const code of localeParams) {
    for (const cat of CATEGORIES) params.push({ slug: code, sub: cat.id });
    params.push({ slug: code, sub: 'tools' });
  }
  return params;
}

export default async function Page({ params }: { params: Promise<{ slug: string; sub: string }> }) {
  const { slug, sub } = await params;
  if (!isLocale(slug) || slug === 'en') notFound();
  const locale = slug;
  const t = DICT[locale] ?? DICT.en;

  if (sub === 'tools') {
    return (
      <ShellClient locale={locale} crumb={t.nav.tools} home={'/' + locale + '/'}>
        <div className="page">
          <div className="rail-head" style={{ marginTop: 0 }}>
            <h2>{t.home.all}</h2>
          </div>
          <div className="tool-grid">
            {[...TOOL_MAP.values()].slice(0, 48).map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
          </div>
        </div>
      </ShellClient>
    );
  }

  const meta = CATEGORY_MAP.get(sub as CategoryId);
  if (!meta) notFound();
  return (
    <ShellClient locale={locale} crumb={meta!.name[locale === 'zh' ? 'zh' : 'en']} home={'/' + locale + '/'}>
      <CategoryPageView cat={sub as CategoryId} locale={locale} />
    </ShellClient>
  );
}
