import Link from 'next/link';
import { DICT, type Locale, localeBase } from '@/lib/i18n';
import { docText } from '@/lib/docs-copy';
import { Icon } from '@/components/icons';
import { CodeBlock } from '@/components/CodeBlock';

export const GITHUB_URL = 'https://github.com/luvchippy/jellykit-os';
const WORKER_URL = 'https://jellykit-resolver.your-subdomain.workers.dev';

export function DocsView({ locale }: { locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const base = localeBase(locale);
  const repo = GITHUB_URL;
  const D = (key: Parameters<typeof docText>[1]) => docText(locale, key);
  const copy = t.common.copy;
  const copied = t.common.copied;
  const devCmd = ['npm ci', 'npm run dev'].join('\n');
  const deployCmd = ['npm ci', 'npm run build', 'npm run gen:sitemap', 'npx wrangler deploy'].join('\n');
  const workerStep6Cmd = ['npm run build', 'SITE_ORIGIN=https://你的站点 npm run gen:sitemap', 'npx wrangler deploy'].join('\n');
  const bashTest = [
    `curl ${WORKER_URL}/health`,
    `curl -X POST ${WORKER_URL}/api/resolve \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"url":"https://www.douyin.com/video/7665930064613199114"}'`,
  ].join('\n');
  const psTest = [
    `Invoke-RestMethod ${WORKER_URL}/health`,
    `Invoke-RestMethod -Method Post -Uri ${WORKER_URL}/api/resolve -ContentType 'application/json' -Body '{"url":"https://www.douyin.com/video/7665930064613199114"}'`,
  ].join('\n');

  return (
    <div className="page">
      <div className="tool-hero">
        <div className="tool-head">
          <span className="tool-icon" style={{ background: 'var(--brand-ramp)' }}><Icon name="book" size={22} /></span>
          <div>
            <div className="eyebrow"><i />v0.3 · Docs</div>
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
          <h2>{D('whatTitle')}</h2>
          <p>{D('whatBody')}</p>
          <ul>
            <li>{D('point1')}</li>
            <li>{D('point2')}</li>
            <li>{D('point3')}</li>
            <li>{D('point4')}</li>
          </ul>
        </section>

        <section className="docs-card" id="worker">
          <h2>{D('workerTitle')}</h2>
          <p>{D('workerIntro')}</p>
          <p className="docs-note">{D('workerBuiltin')}</p>

          <h3>{D('workerStep1')}</h3>
          <p>{D('workerStep1Body')}</p>
          <CodeBlock code="cd worker" language="bash" title="bash" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep2')}</h3>
          <p>{D('workerStep2Body')}</p>
          <CodeBlock code="npx wrangler login" language="bash" title="bash / PowerShell" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep3')}</h3>
          <p>{D('workerStep3Body')}</p>
          <CodeBlock code="openssl rand -hex 32" language="bash" title="bash · secret generator" copyLabel={copy} copiedLabel={copied} />
          <CodeBlock code="[guid]::NewGuid().ToString('N')" language="powershell" title="PowerShell · secret generator" copyLabel={copy} copiedLabel={copied} />
          <CodeBlock code="npx wrangler secret put DOWNLOAD_SECRET" language="bash" title="bash / PowerShell" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep4')}</h3>
          <p>{D('workerStep4Body')}</p>
          <CodeBlock code="npx wrangler deploy" language="bash" title="bash / PowerShell" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep5')}</h3>
          <p>{D('workerStep5Body')}</p>
          <CodeBlock code={bashTest} language="bash" title="bash · curl" copyLabel={copy} copiedLabel={copied} />
          <CodeBlock code={psTest} language="powershell" title="PowerShell" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep6')}</h3>
          <p>{D('workerStep6Body')}</p>
          <CodeBlock code={`window.__JK_RESOLVER_BASE__ = 'https://your-worker.workers.dev';`} language="jsx" title="public/resolver-config.js" copyLabel={copy} copiedLabel={copied} />
          <CodeBlock code={workerStep6Cmd} language="bash" title="bash · site deploy" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('workerStep7')}</h3>
          <p>{D('workerStep7Body')}</p>

          <h3>{D('workerImagebedTitle')}</h3>
          <p>{D('workerImagebedBody')}</p>
          <CodeBlock code={'# Build-time environment variables (Cloudflare Workers Builds or shell)\nimagebed = https://your-image-host.example.com'} language="bash" title="Build variables" copyLabel={copy} copiedLabel={copied} />

          <h3>{D('messageWebhookTitle')}</h3>
          <p>{D('messageWebhookBody')}</p>
          <CodeBlock code={'# Optional override: route the message board to your own webhook (HMAC signed server-side)\nnpx wrangler secret put MESSAGE_WEBHOOK_URL\nnpx wrangler secret put MESSAGE_WEBHOOK_SECRET\n\n# Optional browser-direct build variable (public endpoints only)\nmessage_webhook = https://your-webhook.example.com/message'} language="bash" title="Message board → webhook" copyLabel={copy} copiedLabel={copied} />
        </section>

        <section className="docs-card">
          <h2>{D('stackTitle')}</h2>
          <ul>
            <li><b>Framework</b>: Next.js 15 (App Router, <code>output: &apos;export&apos;</code>), React 19, TypeScript</li>
            <li><b>Styling</b>: {D('stackStyle')}</li>
            <li><b>Engines</b>: <code>lib/ops/*</code> {D('stackEngines')}</li>
            <li><b>Libraries</b>: CodeMirror 6 (GitHub theme), highlight.js, Canvas, WebCrypto, WebAudio, pdf-lib, PDF.js, fflate, jsQR, JsBarcode, qrcode, lucide-react</li>
            <li><b>i18n</b>: <code>lib/i18n.ts</code> · zh / en / ja / ko / ru · {D('stackI18n')}</li>
          </ul>
        </section>

        <section className="docs-card">
          <h2>{D('localTitle')}</h2>
          <p>{D('localBody')}</p>
          <CodeBlock code={devCmd} language="bash" title="bash" copyLabel={copy} copiedLabel={copied} />
          <p>{D('localOpen')}</p>
        </section>

        <section className="docs-card">
          <h2>{D('deployTitle')}</h2>
          <p>{D('deployBody')}</p>
          <CodeBlock code={deployCmd} language="bash" title="bash" copyLabel={copy} copiedLabel={copied} />
          <p>{D('deployNote')}</p>
        </section>

        <section className="docs-card">
          <h2>{D('privacyTitle')}</h2>
          <p>{D('privacyBody')}</p>
          <p>{D('privacyNote')}</p>
        </section>

        <section className="docs-card">
          <h2>{D('licenseTitle')}</h2>
          <p>{D('licenseBody')}</p>
          <p><a className="gh-cta" href={repo} target="_blank" rel="noreferrer"><Icon name="github" size={16} />github.com/luvchippy/jellykit-os</a></p>
          <p className="hint">{D('licenseNote')}</p>
        </section>
      </div>

      <div className="rail-head">
        <h2>{t.home.categories}</h2>
        <Link href={base + '/'}>{D('backHome')} →</Link>
      </div>
    </div>
  );
}
