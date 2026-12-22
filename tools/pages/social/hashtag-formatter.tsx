'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Hashtag Formatter: one keyword box and a chip cloud of generated tags (T5). */
export default function HashtagFormatterPage({ locale }: PageProps) {
  const tool = useTool('hashtag-formatter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const tags = out ? out.split(/\s+/).filter(Boolean) : [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${tags.length} ${uiText(locale, '个话题标签', 'hashtags')} · ${[...out].length} ${c.chars}`}
      </ToolStatus>
      <Center>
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
              <span className="ws-field-label">{uiText(locale, '关键词', 'Keywords')}</span>
              <textarea
                className="ws-input ws-input-area"
                rows={4}
                placeholder={uiText(locale, '用逗号或换行分隔，例如：react js, web development', 'Separate with commas or new lines, e.g. react js, web development')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
              <small>{uiText(locale, '空格和标点会被去掉，每个词会转成小写 #标签。', 'Spaces and punctuation are dropped; each word becomes a lowercase #tag.')}</small>
            </label>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={tags.length ? `${tags.length} ${uiText(locale, '个标签', 'tags')}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {tags.length ? (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 16 }}>
                {tags.map((tag, index) => (
                  <span key={tag + index} style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 11px', borderRadius: 999, border: '1px solid var(--edge)', background: 'var(--field)', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{tag}</span>
                ))}
              </div>
              <div style={{ borderTop: '1px solid var(--edge)' }}>
                <pre className="tk-pre">{out}</pre>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}