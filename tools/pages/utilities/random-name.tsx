'use client';

import { useEffect, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Random Name Generator: made-up names and usernames for testing (T5). */
export default function RandomNamePage({ locale }: PageProps) {
  const tool = useTool('random-name');
  const c = wsCopy(locale);
  const started = useRef(false);
  useEffect(() => {
    if (!tool.spec || started.current) return;
    started.current = true;
    void tool.run();
  }, [tool.spec, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const out = (tool.result?.text ?? '').trim();
  const words = out.split(/\s+/).filter(Boolean);
  const name = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const sum = [...out].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  const username = words.length ? '@' + words.join('_').toLowerCase() + String(10 + (sum % 90)) : '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? name + ' · ' + username : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '虚构身份', 'Fictional identity')}
          tools={(
            <button className="ws-icon-btn" type="button" title={uiText(locale, '重新生成', 'Generate again')} aria-label={uiText(locale, '重新生成', 'Generate again')} onClick={() => void tool.run()}>
              <Icon name="sparkles" size={15} />
            </button>
          )}
        >
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile">
              <span>{uiText(locale, '姓名', 'Name')}</span>
              <strong>{name || '—'}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '用户名', 'Username')}</span>
              <strong className="mono">{username || '—'}</strong>
            </div>
          </div>
          <div style={{ padding: '0 14px 14px' }}>
            <button className="btn btn-primary ws-btn-full" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
              <Icon name="sparkles" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Generate again')}
            </button>
          </div>
          <ResultRow label={uiText(locale, '词组种子', 'Word seed')} value={out || '—'} />
        </Card>
      </Center>
    </>
  );
}
