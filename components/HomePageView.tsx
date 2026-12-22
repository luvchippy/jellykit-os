import Link from 'next/link';
import { DICT, L2, LOCALES, type Locale, localeBase } from '@/lib/i18n';
import { toolTitle, toolDesc } from '@/lib/tool-i18n';
import { TOOLS, TOOL_MAP, type CategoryId } from '@/lib/registry';
import { CATEGORIES, categoryName, categoryTagline } from '@/lib/categories';
import { Icon } from './icons';
import { PrefsCard, RecentFilesCard, FavoritesCard } from './ToolPrefs';
import { MessageBoard } from './MessageBoard';
import { HomeDropCard } from './HomeDropCard';
import { shortDesc } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import type { CategoryMeta } from '@/lib/categories';
import type { Tool } from '@/lib/registry';

const GITHUB_URL = 'https://github.com/luvchippy/jellykit-os';
const IMAGE_HOST_URL = 'https://img.luvz.top';

const QUICK_IDS = ['photo-editor', 'image-compress', 'image-convert', 'pdf-merge', 'pdf-split', 'pdf-compress', 'csv-studio', 'json-formatter', 'password-generator', 'unit-converter', 'zip-create', 'word-counter'];
const TOP_IDS = ['photo-editor', 'pdf-editor', 'pdf-studio', 'image-compress', 'pdf-merge', 'base64', 'image-convert', 'password-generator', 'invoice-generator', 'csv-studio', 'color-tools', 'qr-generator', 'word-counter', 'json-formatter', 'image-crop', 'hash-generator', 'video-trim', 'image-watermark', 'exif-viewer', 'unix-timestamp'];
const TASK_IDS = ['jpg-to-png', 'png-to-jpg', 'webp-to-jpg', 'webp-to-png', 'remove-white-background', 'pdf-to-jpg', 'pdf-sign', 'pdf-protect', 'image-watermark', 'pdf-to-text', 'svg-to-png', 'video-to-gif'];
const SECURITY_IDS = ['password-generator', 'text-redactor', 'passphrase-generator', 'random-string', 'secret-generator', 'exif-viewer', 'exif-remover', 'jwt-inspect'];

const pick = (ids: string[]) => ids.map((id) => TOOL_MAP.get(id)).filter((x): x is Tool => Boolean(x));

const LAYOUTS: Record<CategoryId, 'A' | 'B' | 'C' | 'D'> = {
  images: 'A', pdf: 'B', data: 'B', developer: 'C', text: 'D', design: 'B',
  business: 'B', social: 'C', security: 'A', files: 'C', utilities: 'C', media: 'C',
};

function Swatch({ cat, size = 13, name, icon }: { cat: CategoryMeta; size?: number; name?: string; icon?: boolean }) {
  return (
    <span className="swatch" data-cat={cat.id} style={name ? undefined : { width: size + 14, height: size + 14 }}>
      <Icon name={cat.icon} size={size} strokeWidth={2.4} />
    </span>
  );
}

function HomeSection({ cat, index, locale, t, base }: { cat: CategoryMeta; index: number; locale: Locale; t: typeof DICT.en; base: string }) {
  const all = TOOLS.filter((x) => x.category === cat.id);
  const featured = cat.featured.map((id) => TOOL_MAP.get(id)).filter(Boolean) as Tool[];
  const popular = cat.popular.map((id) => TOOL_MAP.get(id)).filter(Boolean) as Tool[];
  const layout = LAYOUTS[cat.id];
  const title = categoryName(cat, locale);
  const num = String(index + 1).padStart(2, '0');
  const href = (tool: Tool) => base + '/tools/' + tool.id + '/';
  const sub = categoryTagline(cat, locale);
  const moreHref = base + '/' + cat.id + '/';

  return (
    <section className="home-section" data-cat={cat.id} id={'cat-' + cat.id}>
      <div className="sh">
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span className="sh-num">{num}</span>
          <div className="sh-titles">
            <h2 className="sh-title">{title}</h2>
            <p className="sh-sub">{sub}</p>
          </div>
        </div>
        <Link className="sh-more" href={moreHref}>{all.length} {uiText(locale, '个工具', 'tools')} →</Link>
      </div>
      <div className="hs-wrap">
        {layout === 'A' && (
          <>
            <div className="hs-a">
              <Link href={href(featured[0])} className="press hs-big">
                <span className="hs-big-icon"><Icon name={cat.icon} size={26} strokeWidth={2.2} /></span>
                <span className="hs-big-name">{toolTitle(featured[0], locale)}</span>
                <span className="hs-big-desc">{shortDesc(toolDesc(featured[0], locale))}</span>
                <span className="hs-go">{uiText(locale, '打开', 'Open')} <Icon name="chevron" size={14} /></span>
              </Link>
              <div className="hs-a-side">
                {featured.slice(1, 3).map((tool) => (
                  <Link key={tool.id} href={href(tool)} className="press hs-med">
                    <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={15} strokeWidth={2.4} /></span>
                    <span className="hs-name">{toolTitle(tool, locale)}</span>
                    <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="hs-small-grid">
              {[...featured.slice(3), ...popular.filter((p) => !featured.some((f) => f.id === p.id)).slice(0, 2)].slice(0, 4).map((tool) => (
                <Link key={tool.id} href={href(tool)} className="press hs-mini">
                  <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={12} strokeWidth={2.4} /></span>
                  <span className="hs-name">{toolTitle(tool, locale)}</span>
                  <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
                </Link>
              ))}
            </div>
          </>
        )}
        {layout === 'B' && (
          <div className="hs-b">
            <div className="hs-b-feats">
              {featured.slice(0, 4).map((tool) => (
                <Link key={tool.id} href={href(tool)} className="press hs-med">
                  <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={15} strokeWidth={2.4} /></span>
                  <span className="hs-name">{toolTitle(tool, locale)}</span>
                  <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
                </Link>
              ))}
            </div>
            <div className="hs-also">
              <div className="hs-also-title">{t.h2.alsoIn.replace('{cat}', title)}</div>
              {popular.filter((p) => !featured.some((f) => f.id === p.id)).slice(0, 6).map((tool) => (
                <Link key={tool.id} href={href(tool)} className="hs-also-row">
                  <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={11} strokeWidth={2.4} /></span>
                  <span>{toolTitle(tool, locale)}</span>
                  <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        {layout === 'C' && (
          <div className="hs-grid">
            {[...featured, ...popular.filter((p) => !featured.some((f) => f.id === p.id))].slice(0, 7).map((tool, i) => (
              <Link key={tool.id} href={href(tool)} className={'press hs-card' + (i === 0 ? ' hs-card-lead' : '')}>
                <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={13} strokeWidth={2.4} /></span>
                <span className="hs-name">{toolTitle(tool, locale)}</span>
                <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
              </Link>
            ))}
          </div>
        )}
        {layout === 'D' && (
          <div className="hs-rail-wrap">
            <div className="hs-rail">
              {[...featured, ...popular.filter((p) => !featured.some((f) => f.id === p.id))].slice(0, 8).map((tool) => (
                <Link key={tool.id} href={href(tool)} className="press hs-rail-card">
                  <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={16} strokeWidth={2.4} /></span>
                  <span className="hs-name">{toolTitle(tool, locale)}</span>
                  <span className="hs-desc">{shortDesc(toolDesc(tool, locale))}</span>
                  <span className="hs-go">{uiText(locale, '打开', 'Open')} <Icon name="arrow-right" size={13} /></span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
      <Link href={moreHref} className="hs-all">
        <span>{t.h2.allOf.replace('{n}', String(all.length)).replace('{cat}', title)}</span>
        <Icon name="arrow-right" size={16} />
      </Link>
    </section>
  );
}

export function HomePageView({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const base = localeBase(locale);

  const counts: Record<string, number> = {};
  for (const tool of TOOLS) counts[tool.category] = (counts[tool.category] ?? 0) + 1;

  const quick = pick(QUICK_IDS);
  const top = pick(TOP_IDS);
  const tasks = pick(TASK_IDS);
  const securityTools = pick(SECURITY_IDS);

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
            <a className="btn btn-primary btn-lg" href="#all-tools">{t.hero.primary}</a>
            <a className="btn btn-lg" href={IMAGE_HOST_URL} target="_blank" rel="noreferrer"><Icon name="upload" size={15} />{t.h2.imageHost}</a>
            <a className="gh-cta" href={GITHUB_URL} target="_blank" rel="noreferrer"><Icon name="github" size={15} />{t.footer.star}</a>
          </div>
          <HomeDropCard locale={locale} />
        </div>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <div className="hero-panel">
            <h3>{t.stats.headline.replace('{tools}', String(TOOLS.length)).replace('{langs}', String(LOCALES.length))}</h3>
            <p>{t.stats.note}</p>
            <div className="rail-stats" style={{ marginTop: 12 }}>
              <div className="rail-stat"><b>{TOOLS.length}</b><span>{t.stats.tools}</span></div>
              <div className="rail-stat"><b>{CATEGORIES.length}</b><span>{t.stats.categories}</span></div>
              <div className="rail-stat"><b>{LOCALES.length}</b><span>{t.stats.locales}</span></div>
            </div>
          </div>
          <MessageBoard locale={locale} />
          <PrefsCard locale={locale} />
        </div>
      </div>

      <section className="home-section" id="quick-actions">
        <div className="sh">
          <div className="sh-titles"><h2 className="sh-title">{t.h2.quickActions}</h2><p className="sh-sub">{t.h2.quickActionsSub}</p></div>
          <a className="sh-more" href="#all-tools">{t.home.allLink} →</a>
        </div>
        <div className="qa-grid">
          {quick.map((tool) => {
            const cat = CATEGORIES.find((c) => c.id === tool.category)!;
            return (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="press qa-card" data-cat={cat.id}>
                <span className="qa-icon"><Icon name={cat.icon} size={17} strokeWidth={2.4} /></span>
                <span className="qa-name">{toolTitle(tool, locale)}</span>
                <span className="qa-cat">{categoryName(cat, locale)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-section" id="recent">
        <div className="rt-grid">
          <RecentFilesCard locale={locale} />
          <FavoritesCard locale={locale} />
        </div>
      </section>

      <section className="home-section" id="top-used">
        <div className="sh">
          <div className="sh-titles"><h2 className="sh-title">{t.h2.topUsed}</h2><p className="sh-sub">{t.h2.topUsedSub}</p></div>
        </div>
        <div className="top-grid">
          {top.map((tool, i) => {
            const cat = CATEGORIES.find((c) => c.id === tool.category)!;
            return (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="top-row" data-cat={cat.id}>
                <span className="top-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="swatch" data-cat={cat.id} style={{ width: 32, height: 32, borderRadius: 10, display: 'grid', placeItems: 'center' }}><Icon name={cat.icon} size={14} strokeWidth={2.4} /></span>
                <span className="top-name">{toolTitle(tool, locale)}</span>
                <span className="top-cat">{categoryName(cat, locale)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-section">
        <div className="sh">
          <div className="sh-titles"><h2 className="sh-title">{t.h2.commonTasks}</h2><p className="sh-sub">{t.h2.commonTasksSub}</p></div>
        </div>
        <div className="task-rail">
          {tasks.map((tool) => {
            const cat = CATEGORIES.find((c) => c.id === tool.category)!;
            return (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="press task-pill" data-cat={cat.id}>
                <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={12} strokeWidth={2.4} /></span>
                <span>{toolTitle(tool, locale)}</span>
                <Icon name="arrow-right" size={13} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-section" id="all-tools">
        <div className="sh">
          <div className="sh-titles"><h2 className="sh-title">{t.h2.browseTitle.replace('{n}', String(TOOLS.length))}</h2><p className="sh-sub">{t.h2.browseSub}</p></div>
        </div>
        <div className="cat-grid">
          {CATEGORIES.map((cat) => (
            <Link key={cat.id} className="press cat-card" data-cat={cat.id} href={base + '/' + cat.id + '/'}>
              <span className="swatch" data-cat={cat.id}><Icon name={cat.icon} size={17} strokeWidth={2.4} /></span>
              <span className="name">{categoryName(cat, locale)}</span>
              <span className="n">{counts[cat.id] ?? 0}</span>
            </Link>
          ))}
        </div>
      </section>

      {CATEGORIES.map((cat, i) => (
        <HomeSection key={cat.id} cat={cat} index={i} locale={locale} t={t} base={base} />
      ))}

      <section className="home-section">
        <div className="privacy-box">
          <div className="privacy-dark">
            <h2 className="privacy-title">{t.h2.privacyTitle}</h2>
            <div className="privacy-feats">
              {t.h2.privacyFeat.map(([title, desc]) => (
                <div className="privacy-feat" key={title}>
                  <i><Icon name="check" size={18} strokeWidth={2.6} /></i>
                  <b>{title}</b><span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="privacy-light">
            <div className="pl-head">{t.h2.privacyTools} · {securityTools.length}</div>
            {securityTools.map((tool) => (
              <Link key={tool.id} href={base + '/tools/' + tool.id + '/'} className="pl-row">
                <span className="swatch" data-cat="security"><Icon name="shield" size={13} strokeWidth={2.4} /></span>
                <span>{toolTitle(tool, locale)}</span>
                <small>{shortDesc(toolDesc(tool, locale))}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section faq-wrap" id="faq">
        <div className="sh"><div className="sh-titles"><h2 className="sh-title">{t.h2.faqTitle}</h2></div></div>
        {t.h2.faq.map(([q, a], i) => (
          <details className="faq-item" key={q} open={i === 0}>
            <summary><h3>{q}</h3><span className="faq-mark" aria-hidden><Icon name="chevron-down" size={18} /></span></summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <section className="about-box" id="about">
        <h2>{t.h2.aboutTitle}</h2>
        <p>{t.h2.aboutBody1}</p>
        <p>{t.h2.aboutBody2}</p>
        <div className="about-links">
          <a className="btn btn-primary" href={GITHUB_URL} target="_blank" rel="noreferrer"><Icon name="github" size={15} />{t.h2.aboutCta}</a>
          <Link className="btn" href={base + '/docs/'}><Icon name="book" size={15} />{t.footer.docs}</Link>
          <a className="btn" href={IMAGE_HOST_URL} target="_blank" rel="noreferrer"><Icon name="upload" size={15} />{t.h2.imageHostCta}</a>
        </div>
      </section>
    </div>
  );
}