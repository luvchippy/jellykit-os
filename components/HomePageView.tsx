import Link from 'next/link';
import { DICT, L2, type Locale } from '@/lib/i18n';
import { TOOLS } from '@/lib/registry';
import { CATEGORIES } from '@/lib/categories';
import { ToolCard } from './ToolCard';
import { Icon } from './icons';

export function HomePageView({ locale }: { locale: Locale }) {
  const t = (DICT[L2(locale)] ?? DICT.en);
  const base = locale.startsWith('zh') ? '/zh' : '';

  const counts: Record<string, number> = {};
  for (const tool of TOOLS) counts[tool.category] = (counts[tool.category] ?? 0) + 1;

  const featuredIds = ['image-compress', 'pdf-merge', 'json-formatter', 'base64', 'qr-generator', 'hash-generator', 'image-watermark', 'csv-to-json'];
  const featured = featuredIds.map((id) => TOOLS.find((x) => x.id === id)).filter(Boolean) as typeof TOOLS;

  return (
    <div className="page">
      <div className="hero-grid">
        <div>
          <div className="eyebrow"><i />{t.hero.eyebrow}</div>
          <h1 className="hero-title">
            {t.hero.title1}
            <br />
            <mark>{t.hero.title2}</mark>
          </h1>
          <p className="hero-sub">{t.hero.sub}</p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="https://buymeacoffee.com/" target="_blank" rel="noreferrer">
              {t.hero.support}
            </a>
            <a className="btn btn-lg" href="mailto:hello@example.com">{t.hero.contact}</a>
          </div>

          <div className="drop-card">
            <div className="drop-plus">+</div>
            <h2 className="drop-title">{t.drop.title}</h2>
            <p className="drop-sub">{t.drop.sub}</p>
            <div className="chips">
              {t.drop.chips.map((chip) => <span className="chip" key={chip}>{chip}</span>)}
            </div>
            <div className="drop-actions">
              <label className="btn btn-primary">
                {t.drop.choose}
                <input type="file" className="sr-only" multiple />
              </label>
              <span className="hint">· {t.drop.hint}</span>
            </div>
          </div>
        </div>

        <div className="card sponsor">
          <h3>{t.sponsor.title}</h3>
          <p>{t.sponsor.sub}</p>
          <div className="sponsor-slot">{t.sponsor.cta}</div>
          <div className="sponsor-slot" style={{ marginTop: 10 }}>
            <strong>{TOOLS.length}</strong> {locale.startsWith('zh') ? '个工具 · 100% 本地' : 'tools · 100% local'}
          </div>
        </div>
      </div>

      <div className="rail-head">
        <h2>{t.home.categories}</h2>
        <Link href={`${base}/images/`}>{t.home.allLink} →</Link>
      </div>
      <div className="cat-grid">
        {CATEGORIES.map((cat) => (
          <Link className="card press cat-card" href={`${base}/${cat.id}/`} key={cat.id}>
            <span className="swatch" style={{ background: cat.color }}>
              <Icon name={cat.icon} size={15} strokeWidth={2.4} />
            </span>
            <span className="name">{cat.name[L2(locale)]}</span>
            <span className="n">{counts[cat.id] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="rail-head">
        <h2>{t.home.popular}</h2>
        <Link href={`${base}/images/`}>{t.home.allLink} →</Link>
      </div>
      <div className="tool-grid">
        {featured.map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
      </div>

      <div className="rail-head">
        <h2>{t.home.all}</h2>
        <span className="hint">{TOOLS.length}</span>
      </div>
      <div className="tool-grid">
        {TOOLS.slice(0, 24).map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
      </div>
    </div>
  );
}
