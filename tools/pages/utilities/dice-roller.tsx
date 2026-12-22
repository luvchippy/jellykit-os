'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type RollHistory = { text: string; at: string };

/** Dice Roller & Coin Flip: roll spec dice, keep a short history, flip a fair coin locally (T5). */
export default function DiceRollerPage({ locale }: PageProps) {
  const tool = useTool('dice-roller');
  const c = wsCopy(locale);
  const [history, setHistory] = useState<RollHistory[]>([]);
  const lastResult = useRef<typeof tool.result>(null);
  const [coin, setCoin] = useState<'heads' | 'tails' | null>(null);
  const [flips, setFlips] = useState(0);

  useEffect(() => {
    if (tool.result && tool.result !== lastResult.current) {
      lastResult.current = tool.result;
      const text = tool.result.text ?? '';
      if (text.includes('=')) {
        const at = new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
        setHistory((prev) => [{ text, at }, ...prev].slice(0, 12));
      }
    }
  }, [tool.result, locale]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = out.match(/^(.+?)\s*=\s*(-?\d+)$/);
  const rolls = m ? m[1].split(/\s*\+\s*/).filter((s) => s.trim()) : [];
  const total = m ? m[2] : '';
  const sides = Number(tool.opts.sides ?? 6);
  const coinLabel = coin === 'heads' ? uiText(locale, '正面', 'Heads') : coin === 'tails' ? uiText(locale, '反面', 'Tails') : '';
  const flipCoin = () => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    setCoin(buf[0] % 2 === 0 ? 'heads' : 'tails');
    setFlips((n) => n + 1);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={m || coin ? 'ok' : undefined}>
        {tool.error ? tool.error : m ? out : coin ? coinLabel + ' · ' + uiText(locale, '抛硬币', 'Coin flip') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '掷骰子', 'Dice')}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="sides" />
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" disabled={tool.busy} onClick={() => void tool.run()}>
              <Icon name="play" size={14} />{tool.busy ? c.running : uiText(locale, '掷骰子', 'Roll dice')}
            </button>
            <span className="tk-note">{sides + ' ' + uiText(locale, '面', 'sides') + ' × ' + String(tool.opts.count ?? 2)}</span>
          </div>
        </Card>
        <Card title={c.result}>
          {m ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              {rolls.map((value, index) => (
                <div className="tk-result-tile" key={index}>
                  <span>{'d' + sides + ' #' + (index + 1)}</span>
                  <strong className="mono" style={{ fontSize: 26 }}>{value}</strong>
                </div>
              ))}
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '总和', 'Total')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{total}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '点击“掷骰子”开始。', 'Press “Roll dice” to start.')}</div>
          )}
          {history.length ? (
            <div style={{ borderTop: '1px solid var(--edge)' }}>
              <div className="tk-scroll">
                {history.map((item, index) => (
                  <ResultRow key={index} label={item.at} value={item.text} />
                ))}
              </div>
            </div>
          ) : null}
        </Card>
        <Card title={uiText(locale, '抛硬币', 'Coin flip')}>
          <div className="tk-time" style={{ fontSize: 42 }}>{coin ? coinLabel : '—'}</div>
          <div className="tk-actions-row" style={{ justifyContent: 'center', padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={flipCoin}>
              <Icon name="sparkles" size={14} />{uiText(locale, '抛硬币', 'Flip coin')}
            </button>
            <span className="tk-note">{uiText(locale, '已抛', 'Flips') + ': ' + flips}</span>
          </div>
        </Card>
      </Center>
    </>
  );
}
