import Link from 'next/link';
import { CATEGORY_MAP, categoryName } from '@/lib/categories';
import { DICT, L2, type Locale } from '@/lib/i18n';
import type { Tool } from '@/lib/registry';
import { shortDesc } from '@/lib/format';
import { Icon } from './icons';

export function ToolCard({ tool, locale, compact }: { tool: Tool; locale: Locale; compact?: boolean }) {
  const cat = CATEGORY_MAP.get(tool.category);
  const t = (DICT[locale] ?? DICT.en);
  return (
    <Link className="card press tool-card" href={`${locale === 'en' ? '' : '/' + locale}/tools/${tool.id}/`}>
      <span className="tc-top">
        <span className="swatch" data-cat={tool.category} style={{ background: cat?.color ?? 'var(--yellow)' }}>
          <Icon name={cat?.icon ?? 'wrench'} size={13} strokeWidth={2.4} />
        </span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{categoryName(cat!, locale)}</span>
      </span>
      <h3>{tool.title[L2(locale)]}</h3>
      {!compact && <p>{shortDesc(tool.desc[L2(locale)])}</p>}
      <span className="tc-foot">
        <span className="badge">{t.localBadge}</span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{tool.id}</span>
      </span>
    </Link>
  );
}
