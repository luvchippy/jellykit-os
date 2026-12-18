import { ToolCard } from '@/components/ToolCard';
import { CATEGORY_MAP } from '@/lib/categories';
import { DICT } from '@/lib/i18n';
import { toolsByCategory } from '@/lib/registry';
import type { CategoryId } from '@/lib/registry';

export function CategoryPageView({ cat, locale }: { cat: CategoryId; locale: string }) {
  const t = DICT[locale] ?? DICT.en;
  const meta = CATEGORY_MAP.get(cat)!;
  const tools = toolsByCategory(cat);

  return (
    <div className="page page--tool">
      <div className="tool-hero">
        <div className="tool-head">
          <span className="tool-icon" style={{ background: meta.color }}>
            <span style={{ fontWeight: 900, fontSize: 16 }}>{tools.length}</span>
          </span>
          <div>
            <h1>{meta.name[locale === 'zh' ? 'zh' : 'en']}</h1>
            <p className="sub">
              {locale === 'zh'
                ? tools.length + ' 个工具，全部在浏览器本地运行。'
                : tools.length + ' tools, all running locally in your browser.'}
            </p>
          </div>
        </div>
      </div>
      <div className="tool-grid" style={{ marginTop: 18 }}>
        {tools.map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
      </div>
    </div>
  );
}
