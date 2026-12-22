'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Number to Words: English words for any number (T5). */
export default function NumberToWordsPage({ locale }: PageProps) {
  const tool = useTool('number-to-words');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const words = out ? out.split(/\s+/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '数字', 'Number')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input mono" type="text" inputMode="decimal" placeholder="1234" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '支持负数、小数与超大整数', 'Supports negatives, decimals and very large integers')}</small>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '英文单词', 'In words')}</span>
                <strong style={{ fontSize: 24, textTransform: 'capitalize', wordBreak: 'break-word' }}>{out}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '原始数字', 'Source number')}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{tool.text}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{c.words}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{words}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
