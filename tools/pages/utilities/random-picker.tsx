'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Random Picker: pick a winner from a list or shuffle it fairly (T5). */
export default function RandomPickerPage({ locale }: PageProps) {
  const tool = useTool('random-picker');
  const c = wsCopy(locale);
  const [shuffled, setShuffled] = useState<string[] | null>(null);
  useEffect(() => { setShuffled(null); }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const out = (tool.result?.text ?? '').trim();
  const options = tool.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const pick = () => { void tool.run(); };
  const shuffle = () => {
    const list = [...options];
    for (let i = list.length - 1; i > 0; i--) {
      const r = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
      [list[i], list[r]] = [list[r], list[i]];
    }
    setShuffled(list);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out && options.length ? 'ok' : undefined}>
        {tool.error ? tool.error : options.length ? out || c.emptyResultTitle : uiText(locale, '每行输入一个候选项', 'Add one entry per line')}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '候选项', 'Entries')} meta={options.length + ' ' + c.lines}>
          <div style={{ padding: 16 }}>
            <label className="ws-field">
              <span className="ws-field-label">{c.input}</span>
              <textarea
                className="ws-input ws-input-area mono"
                rows={6}
                placeholder={uiText(locale, '每行一个选项，例如：\nred\ngreen\nblue', 'One option per line, e.g.:\nred\ngreen\nblue')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
              <small>{uiText(locale, '每行一个选项；抽取和打乱都在本机完成', 'One option per line; draws and shuffles happen on this device')}</small>
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          <div className="tk-frame-canvas" style={{ background: 'var(--field)', minHeight: 180 }}>
            <span className="tk-note">{uiText(locale, '中选者', 'Winner')}</span>
            <strong className="mono" style={{ fontSize: 'clamp(28px, 6vw, 46px)', lineHeight: 1.15, textAlign: 'center', overflowWrap: 'anywhere' }}>{out || '—'}</strong>
          </div>
          <div className="tk-actions-row" style={{ padding: 14 }}>
            <button className="btn btn-primary" type="button" onClick={pick} disabled={tool.busy || options.length === 0}>
              <Icon name="sparkles" size={14} />{tool.busy ? c.running : uiText(locale, '抽取', 'Pick winner')}
            </button>
            <button className="btn" type="button" onClick={shuffle} disabled={options.length < 2}>
              <Icon name="layers" size={14} />{uiText(locale, '打乱顺序', 'Shuffle order')}
            </button>
          </div>
          {options.length > 0 && (
            <div style={{ padding: '0 14px 14px' }}>
              <div className="tk-actions-row">
                {options.map((item, index) => (
                  <span key={index} className="ws-mini-btn" style={{ cursor: 'default', borderColor: item === out ? 'var(--accent)' : undefined, color: item === out ? 'var(--accent)' : undefined }}>{item}</span>
                ))}
              </div>
            </div>
          )}
          {shuffled && (
            <div style={{ padding: '0 14px 14px' }}>
              <div className="ws-field-label" style={{ marginBottom: 8 }}>{uiText(locale, '打乱后的顺序', 'Shuffled order')}</div>
              <ol className="mono" style={{ margin: 0, paddingInlineStart: 22, fontSize: 13, lineHeight: 1.8 }}>
                {shuffled.map((item, index) => <li key={index}>{item}</li>)}
              </ol>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
