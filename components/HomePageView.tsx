import Link from 'next/link';
import { DICT, L2, LOCALES, type Locale } from '@/lib/i18n';
import { TOOLS } from '@/lib/registry';
import { CATEGORIES } from '@/lib/categories';
import { ToolCard } from './ToolCard';
import { Icon } from './icons';
import { PrefsCard } from './ToolPrefs';

export function HomePageView({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.en;
  const base = locale === 'en' ? '' : '/' + locale;
  const zh = locale.startsWith('zh');

  const counts: Record<string, number> = {};
  for (const tool of TOOLS) counts[tool.category] = (counts[tool.category] ?? 0) + 1;

  const featuredIds = ['image-compress', 'pdf-merge', 'json-formatter', 'base64', 'qr-generator', 'hash-generator', 'image-watermark', 'csv-to-json'];
  const featured = featuredIds.map((id) => TOOLS.find((x) => x.id === id)).filter(Boolean) as typeof TOOLS;
  const quick = TOOLS.slice(0, 6);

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
            <a className="btn btn-lg" href="mailto:zht93060@gmail.com">{t.hero.contact}</a>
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
              <span className="hint">{t.drop.paste} ⌘V</span>
            </div>
            <div className="privacy-row">
              <i />
              <strong>{t.drop.hint}</strong>
              <span>· {t.home2.privacy}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="hero-panel">
            <h3>{zh ? `548 个工具 · ${LOCALES.length} 种语言 · 0 上传` : `548 tools · ${LOCALES.length} languages · 0 uploads`}</h3>
            <p>
              {zh
                ? '纯静态导出，浏览器内完成全部处理。可一键部署到 Cloudflare Pages。'
                : 'Static export, every byte processed in the browser. Deploys to Cloudflare Pages in one click.'}
            </p>
            <div className="rail-stats" style={{ marginTop: 12 }}>
              <div className="rail-stat"><b>{TOOLS.length}</b><span>tools</span></div>
              <div className="rail-stat"><b>{CATEGORIES.length}</b><span>categories</span></div>
              <div className="rail-stat"><b>{LOCALES.length}</b><span>locales</span></div>
            </div>
          </div>

          <div className="card rail-card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="label">{zh ? '常用工具' : 'Quick access'}</span>
              <Link href={base + '/images/'} className="hint">{t.home.allLink} →</Link>
            </div>
            <div className="quick-list">
              {quick.map((tool) => {
                const cat = CATEGORIES.find((c) => c.id === tool.category);
                return (
                  <Link key={tool.id} className="quick-row" href={base + '/tools/' + tool.id + '/'}>
                    <span className="dot" style={{ background: cat?.color }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tool.title[L2(locale)]}</span>
                    <span className="cat">{cat?.name[L2(locale)]}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <PrefsCard locale={locale} />

        </div>
      </div>

      <div className="rail-head">
        <h2>{t.home.categories}</h2>
        <Link href={base + '/images/'}>{t.home.allLink} →</Link>
      </div>
      <div className="cat-grid">
        {CATEGORIES.map((cat) => (
          <Link className="card press cat-card" href={base + '/' + cat.id + '/'} key={cat.id}>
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
        <Link href={base + '/images/'}>{t.home.allLink} →</Link>
      </div>
      <div className="tool-grid">
        {featured.map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
      </div>

      <div className="rail-head">
        <h2>{t.home.all}</h2>
        <span className="hint">{TOOLS.length}</span>
      </div>
      <div className="tool-grid">
        {TOOLS.slice(0, 36).map((tool) => <ToolCard key={tool.id} tool={tool} locale={locale} />)}
      </div>
    </div>
  );
}
