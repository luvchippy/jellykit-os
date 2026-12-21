import Link from 'next/link';
import { CATEGORY_MAP, categoryName } from '@/lib/categories';
import { DICT, L2, type Locale } from '@/lib/i18n';
import { TOOLS, type Tool } from '@/lib/registry';
import { Icon } from './icons';
import { FavouriteButton, RecentRecorder } from './ToolPrefs';

export function ToolShell({
  tool,
  locale,
  children,
  related,
}: {
  tool: Tool;
  locale: Locale;
  children: React.ReactNode;
  related: Tool[];
}) {
  const t = (DICT[locale] ?? DICT.en);
  const cat = CATEGORY_MAP.get(tool.category);
  const base = locale === 'en' ? '' : '/' + locale;
  const sameCategory = TOOLS.filter((item) => item.category === tool.category && item.id !== tool.id).slice(0, 8);

  return (
    <div className="page page--tool">
      <RecentRecorder id={tool.id} />
      <div className="tool-hero">
        <div className="tool-head">
          <span className="tool-icon" data-cat={tool.category} style={{ background: cat?.color ?? 'var(--yellow)' }}>
            <Icon name={cat?.icon ?? 'wrench'} size={20} strokeWidth={2.2} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 8 }}>
              <Link className="label" href={`${base}/${tool.category}/`}>{categoryName(cat!, locale)}</Link>
              <span className="badge">{t.tool.local}</span>
            </div>
            <h1>{tool.title[L2(locale)]}</h1>
            <p className="sub">{tool.desc[L2(locale)]}</p>
          </div>
          <div className="actions">
            <FavouriteButton id={tool.id} locale={locale} />
            <Link className="btn" href={`${base}/`}><Icon name="back" size={14} />{t.tool.back}</Link>
          </div>
        </div>
      </div>

      <div className="card tool-panel">{children}</div>

      {sameCategory.length > 0 && (
        <div className="next-row">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="label">{t.tool.sameCategory}</span>
            <Link className="hint" href={`${base}/${tool.category}/`}>{t.home.allLink} →</Link>
          </div>
          <div className="chips" style={{ marginTop: 8 }}>
            {sameCategory.map((item) => (
              <Link key={item.id} className="chip" href={`${base}/tools/${item.id}/`}>
                {item.title[L2(locale)]}
              </Link>
            ))}
          </div>
        </div>
      )}

      {related.length > 0 && (
        <>
          <div className="rail-head">
            <h2 style={{ fontSize: 16 }}>{t.tool.related}</h2>
            <Link href={`${base}/${tool.category}/`}>{t.home.allLink} →</Link>
          </div>
          <div className="tool-grid related-grid">
            {related.map((item) => (
              <Link key={item.id} className="card press tool-card" href={`${base}/tools/${item.id}/`}>
                <span className="tc-top">
                  <span className="swatch" data-cat={item.category} style={{ background: cat?.color ?? 'var(--yellow)' }}>
                    <Icon name={cat?.icon ?? 'wrench'} size={13} strokeWidth={2.4} />
                  </span>
                  <span className="hint" style={{ marginInlineStart: 'auto' }}>{item.id}</span>
                </span>
                <h3>{item.title[L2(locale)]}</h3>
                <p>{item.desc[L2(locale)]}</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
