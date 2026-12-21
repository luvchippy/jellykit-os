import Link from 'next/link';
import { DICT, type Locale } from '@/lib/i18n';
import { Icon } from '@/components/icons';

export const GITHUB_URL = 'https://github.com/luvchippy/jellykit-os';

export function DocsView({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.en;
  const zh = locale.startsWith('zh');
  const base = locale === 'en' ? '' : '/' + locale;
  const repo = GITHUB_URL;
  const deployCmd = [
    'npm ci',
    'npm run build',
    'npm run gen:sitemap',
    'npx wrangler pages deploy out --project-name jellykit-os --branch main',
  ].join('\n');
  const devCmd = ['npm ci', 'npm run dev'].join('\n');

  return (
    <div className="page">
      <div className="tool-hero">
        <div className="tool-head">
          <span className="tool-icon" style={{ background: 'var(--brand-ramp)' }}><Icon name="book" size={22} /></span>
          <div>
            <div className="eyebrow"><i />v0.1 · Beta</div>
            <h1>{t.docs.title}</h1>
            <p className="sub">{t.docs.sub}</p>
          </div>
          <div className="actions">
            <a className="gh-cta" href={repo} target="_blank" rel="noreferrer"><Icon name="github" size={16} />{t.footer.star}</a>
          </div>
        </div>
      </div>

      <div className="docs-grid" style={{ marginTop: 18 }}>
        <section className="docs-card">
          <h2>{zh ? '这是什么' : 'What this is'}</h2>
          <p>
            {zh
              ? 'jellykit-os 是一个开源的浏览器工具箱：548 个工具覆盖图片、PDF、数据、代码、文本、设计、商务、社交、安全、文件、实用与媒体。所有处理都在你的浏览器里完成，文件不会上传到任何服务器。'
              : 'jellykit-os is an open-source browser toolbox: 548 tools for images, PDFs, data, code, text, design, business, social, security, files, utilities and media. Everything runs in your browser — files are never uploaded to a server.'}
          </p>
          <ul>
            <li>{zh ? '无需注册、无需安装，打开即用' : 'No sign-up, no install — open and use'}</li>
            <li>{zh ? '离线可用（Service Worker + PWA manifest）' : 'Works offline (Service Worker + PWA manifest)'}</li>
            <li>{zh ? '五语界面：English、简体中文、日本語、한국어、Русский' : 'Five UI languages: English, 简体中文, 日本語, 한국어, Русский'}</li>
            <li>{zh ? '可自托管：纯静态导出，任意静态主机都能部署' : 'Self-hostable: a pure static export that runs on any static host'}</li>
          </ul>
        </section>

        <section className="docs-card">
          <h2>{zh ? '技术栈' : 'Tech stack'}</h2>
          <ul>
            <li><b>Framework</b>: Next.js 15 (App Router, <code>output: &apos;export&apos;</code>), React 19, TypeScript</li>
            <li><b>Styling</b>: {zh ? '手写 CSS 设计令牌（无 Tailwind 运行时）· 暖灰底 + 暖调蓝主色 · 深色主题' : 'Hand-written CSS design tokens (no Tailwind runtime) · warm grey paper + warm blue accent · dark theme'}</li>
            <li><b>Engines</b>: <code>lib/ops/*</code> {zh ? '纯函数' : 'pure functions'} + <code>lib/specs/*</code> {zh ? '声明式工具规格' : 'declarative tool specs'}</li>
            <li><b>Libraries</b>: Canvas, WebCrypto, WebAudio, pdf-lib, PDF.js, fflate, jsQR, JsBarcode, qrcode, lucide-react</li>
            <li><b>i18n</b>: <code>lib/i18n.ts</code> · en / zh / ja / ko / ru · {zh ? '缺失回退英文' : 'falls back to English'}</li>
          </ul>
        </section>

        <section className="docs-card">
          <h2>{zh ? '本地开发' : 'Run locally'}</h2>
          <p>{zh ? '需要 Node.js 22+。克隆仓库后：' : 'Requires Node.js 22+. Clone the repo, then:'}</p>
          <pre>{devCmd}</pre>
          <p>{zh ? '打开 http://localhost:3000 即可。' : 'Open http://localhost:3000.'}</p>
        </section>

        <section className="docs-card">
          <h2>{zh ? '部署到 Cloudflare Pages（推荐）' : 'Deploy to Cloudflare Pages (recommended)'}</h2>
          <p>{zh ? '本项目是纯静态站点，只需上传 out/ 目录：' : 'This is a fully static site — publish the out/ directory:'}</p>
          <pre>{deployCmd}</pre>
          <p>{zh ? '也可以把仓库接到 Cloudflare Pages 的 Git 集成：构建命令 npm run build && npm run gen:sitemap，输出目录 out，NODE_VERSION=22。任意静态主机（GitHub Pages、Vercel Static、Nginx）同理，把 out/ 上传即可。' : 'You can also connect the repo through Cloudflare Pages Git integration: build command npm run build && npm run gen:sitemap, output directory out, NODE_VERSION=22. Any static host (GitHub Pages, Vercel Static, Nginx) works the same way — upload out/.'}</p>
        </section>

        <section className="docs-card">
          <h2>{zh ? '隐私与本地处理' : 'Privacy & local processing'}</h2>
          <p>
            {zh
              ? '本站没有后端 API、没有数据库、没有账号系统。文件通过浏览器的 File API 读取，图片/PDF/压缩包由 Canvas、WebAssembly 与 Web Workers 在本地处理。唯一保存在设备上的是主题、语言、最近使用与收藏等偏好（localStorage）。'
              : 'There is no backend API, no database and no account system. Files are read through the browser File API and processed locally with Canvas, WebAssembly and Web Workers. The only data kept on your device is your preferences (theme, language, recent and favourites) in localStorage.'}
          </p>
          <p>{zh ? '自查方法：打开开发者工具 → Network，运行任意工具，不会看到任何文件上传请求。' : 'Verify yourself: open DevTools → Network, run any tool — you will not see any upload request.'}</p>
        </section>

        <section className="docs-card">
          <h2>{zh ? '开源协议' : 'Licence'}</h2>
          <p>MIT License — 欢迎 Fork、修改、自托管与贡献 PR。</p>
          <p>
            <a className="gh-cta" href={repo} target="_blank" rel="noreferrer"><Icon name="github" size={16} />github.com/luvchippy/jellykit-os</a>
          </p>
          <p className="hint">{zh ? '如果这个项目帮到了你，去仓库点个 Star 就是最好的支持。' : 'If this project helps you, a star on the repo is the best support.'}</p>
        </section>
      </div>

      <div className="rail-head">
        <h2>{t.home.categories}</h2>
        <Link href={base + '/'}>{zh ? '返回首页' : 'Back home'} →</Link>
      </div>
    </div>
  );
}