'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Thread Splitter: long post in, numbered post cards out (T5, wide). */
export default function ThreadSplitterPage({ locale }: PageProps) {
  const tool = useTool('thread-splitter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const limit = Number(tool.opts.limit ?? tool.field('limit')?.default ?? 280);
  const parts = out ? out.split(/\n{2,}/).map((part, index) => {
    const match = part.match(/^(\d+)\/(\d+)\s+([\s\S]*)$/);
    return { key: index, head: match ? `${match[1]} / ${match[2]}` : `${index + 1}`, body: match ? match[3] : part };
  }) : [];
  const maxChars = parts.reduce((max, part) => Math.max(max, [...part.body].length), 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${parts.length} ${uiText(locale, '条帖子', 'posts')} · ${uiText(locale, '最长', 'longest')} ${maxChars} / ${limit} ${c.chars}`}
      </ToolStatus>
      <Center wide>
        <Card
          title={c.input}
          meta={`${[...tool.text].length} ${c.chars}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '长文本', 'Long post')}</span>
              <textarea className="ws-input ws-input-area" rows={6} value={tool.text} placeholder={c.inputPlaceholder} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
            </label>
            <FieldControl tool={tool} locale={locale} name="limit" hint={uiText(locale, '每条帖子的字符上限，编号后缀会自动预留空间。', 'Maximum characters per post; room for the numbering prefix is reserved automatically.')} />
          </div>
        </Card>
        <Card
          title={c.result}
          meta={parts.length ? `${parts.length} ${uiText(locale, '条帖子', 'posts')}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {parts.length ? (
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="tk-result-grid">
                <div className="tk-result-tile"><span>{uiText(locale, '帖子数', 'Posts')}</span><strong>{parts.length}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '最长一条', 'Longest post')}</span><strong>{maxChars} <small>/ {limit}</small></strong></div>
              </div>
              {parts.map((part) => (
                <div key={part.key} className="tk-card">
                  <header className="ws-panel-head">
                    <h3 className="label ws-panel-title">{part.head}</h3>
                    <span className="ws-panel-meta">{[...part.body].length} {c.chars}</span>
                  </header>
                  <pre className="tk-pre">{part.body}</pre>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}