import Link from 'next/link';
import { CATEGORY_MAP } from '@/lib/categories';
import { DICT, L2, type Locale } from '@/lib/i18n';
import type { Tool } from '@/lib/registry';
import { Icon } from './icons';

export function ToolCard({ tool, locale, compact }: { tool: Tool; locale: Locale; compact?: boolean }) {
  const cat = CATEGORY_MAP.get(tool.category);
  const t = (DICT[locale] ?? DICT.en);
  return (
    <Link className="card press tool-card" href={`${locale.startsWith('zh') ? '/zh' : ''}/tools/${tool.id}/`}>
      <span className="tc-top">
        <span className="swatch" style={{ background: cat?.color ?? 'var(--yellow)' }}>
          <Icon name={cat?.icon ?? 'wrench'} size={13} strokeWidth={2.4} />
        </span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{cat?.name[L2(locale)]}</span>
      </span>
      <h3>{tool.title[L2(locale)]}</h3>
      {!compact && <p>{tool.desc[L2(locale)]}</p>}
      <span className="tc-foot">
        <span className="badge">{t.localBadge}</span>
        <span className="hint" style={{ marginInlineStart: 'auto' }}>{tool.id}</span>
      </span>
    </Link>
  );
}
