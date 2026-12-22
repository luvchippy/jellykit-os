'use client';

import { useEffect } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Lorem Ipsum: paragraph-count form with the generated paragraphs below (T5). */
export default function LoremIpsumPage({ locale }: PageProps) {
  const tool = useTool('lorem-ipsum', { auto: false });
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec) void tool.run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.spec, tool.opts.count]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const paragraphs = out ? out.split(/\n{2,}/).filter((part) => part.trim()) : [];
  const words = out.trim() ? out.trim().split(/\s+/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : paragraphs.length + ' ' + specText(locale, 'Paragraphs') + ' · ' + words + ' ' + c.words + ' · ' + [...out].length + ' ' + c.chars}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={paragraphs.length + ' ' + specText(locale, 'Paragraphs')}
          tools={<CopyIconButton onClick={() => void tool.copyResult()} label={c.copy} done={tool.copied} disabled={!out} />}
        >
          {out ? (
            <>
              <div className="tk-result-grid" style={{ marginBottom: 14 }}>
                <div className="tk-result-tile"><span>{specText(locale, 'Paragraphs')}</span><strong>{paragraphs.length}</strong></div>
                <div className="tk-result-tile"><span>{c.words}</span><strong>{words}</strong></div>
                <div className="tk-result-tile"><span>{c.chars}</span><strong>{[...out].length}</strong></div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {paragraphs.map((part, index) => (
                  <p key={index} style={{ margin: 0, fontSize: 14, lineHeight: 1.75 }}>{part}</p>
                ))}
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
