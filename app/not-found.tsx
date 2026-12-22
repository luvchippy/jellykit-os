import Link from 'next/link';
import { ShellClient } from '@/components/ShellClient';
import { CATEGORIES, categoryName } from '@/lib/categories';
import { TOOLS } from '@/lib/registry';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';

/** 404 with somewhere to go: the empty page was the least useful screen of the set. */
export default function NotFound() {
  const popular = TOOLS.slice(0, 6);
  return (
    <ShellClient locale="zh" crumb="404" home="/">
      <div className="page">
        <div className="card stub">
          <h2>404</h2>
          <p style={{ marginTop: 8 }}>
            这个页面不存在。试试 <kbd>Ctrl</kbd> + <kbd>K</kbd> 搜索，或者从下面的入口开始。
          </p>
          <div style={{ marginTop: 18, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" href="/">返回首页</Link>
            <Link className="btn" href="/tools/">全部工具</Link>
          </div>
        </div>

        <div className="rail-head">
          <h2>分类</h2>
          <Link href="/tools/">查看全部 →</Link>
        </div>
        <div className="cat-grid">
          {CATEGORIES.map((cat) => (
            <Link key={cat.id} className="card press cat-card" href={'/' + cat.id + '/'}>
              <span className="name">{categoryName(cat, 'zh')}</span>
            </Link>
          ))}
        </div>

        <div className="rail-head">
          <h2>热门工具</h2>
        </div>
        <div className="tool-grid">
          {popular.map((tool) => (
            <Link key={tool.id} className="card press tool-card" href={'/tools/' + tool.id + '/'}>
              <h3>{toolTitle(tool, 'zh')}</h3>
              <p>{toolDesc(tool, 'zh')}</p>
            </Link>
          ))}
        </div>
      </div>
    </ShellClient>
  );
}
