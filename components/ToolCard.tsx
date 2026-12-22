import Link from 'next/link';
import { CATEGORY_MAP, categoryName } from '@/lib/categories';
import { DICT, type Locale, localeBase } from '@/lib/i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import type { Tool } from '@/lib/registry';
import { shortDesc } from '@/lib/format';
import { Icon } from './icons';

export function ToolCard({ tool, locale, compact }: { tool: Tool; locale: Locale; compact?: boolean }) {
  const cat = CATEGORY_MAP.get(tool.category);
  const t = (DICT[locale] ?? DICT.zh);
  return (
    <Link className="card press tool-card" data-cat={tool.category} href={`${localeBase(locale)}/tools/${tool.id}/`}>
      <span className="tc-top">
        <span className="swatch" data-cat={tool.category} style={{ background: cat?.color ?? 'var(--yellow)' }}>
          <Icon name={cat?.icon ?? 'wrench'} size={13} strokeWidth={2.4} />
        </span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{categoryName(cat!, locale)}</span>
      </span>
      <h3>{toolTitle(tool, locale)}</h3>
      {!compact && <p>{shortDesc(toolDesc(tool, locale))}</p>}
      <span className="tc-foot">
        <span className="badge">{t.localBadge}</span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{tool.id}</span>
      </span>
    </Link>
  );
}
