import Link from 'next/link';
import { ShellClient } from '@/components/ShellClient';
import { CATEGORIES, categoryName } from '@/lib/categories';
import { TOOLS } from '@/lib/registry';

/** 404 with somewhere to go: the empty page was the least useful screen of the set. */
export default function NotFound() {
  const popular = TOOLS.slice(0, 6);
  return (
    <ShellClient locale="en" crumb="404" home="/">
      <div className="page">
        <div className="card stub">
          <h2>404</h2>
          <p style={{ marginTop: 8 }}>
            That page does not exist. Try <kbd>Ctrl</kbd> + <kbd>K</kbd>, or start from one of these.
          </p>
          <div style={{ marginTop: 18, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" href="/">Back to home</Link>
            <Link className="btn" href="/tools/">All tools</Link>
          </div>
        </div>

        <div className="rail-head">
          <h2>Categories</h2>
          <Link href="/tools/">View all →</Link>
        </div>
        <div className="cat-grid">
          {CATEGORIES.map((cat) => (
            <Link key={cat.id} className="card press cat-card" href={'/' + cat.id + '/'}>
              <span className="name">{categoryName(cat, 'en')}</span>
            </Link>
          ))}
        </div>

        <div className="rail-head">
          <h2>Popular tools</h2>
        </div>
        <div className="tool-grid">
          {popular.map((tool) => (
            <Link key={tool.id} className="card press tool-card" href={'/tools/' + tool.id + '/'}>
              <h3>{tool.title.en}</h3>
              <p>{tool.desc.en}</p>
            </Link>
          ))}
        </div>
      </div>
    </ShellClient>
  );
}
