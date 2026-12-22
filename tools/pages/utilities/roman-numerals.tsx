'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function fromRoman(input: string): number | null {
  const s = input.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN[s[i]];
    const next = ROMAN[s[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total >= 1 && total <= 3999 ? total : null;
}

/** Roman Numeral Converter: bidirectional between numbers and Roman numerals 1–3999 (T5). */
export default function RomanNumeralsPage({ locale }: PageProps) {
  const tool = useTool('roman-numerals');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const raw = tool.text.trim();
  const out = tool.result?.text ?? '';
  const isRoman = /^[IVXLCDM]+$/i.test(raw);
  const numeric = !isRoman && raw !== '' && Number.isFinite(Number(raw));
  const romanValue = isRoman ? fromRoman(raw) : null;
  const numberText = isRoman ? (romanValue !== null ? String(romanValue) : '—') : numeric ? raw : '—';
  const romanText = isRoman ? (romanValue !== null ? raw.toUpperCase() : '—') : numeric ? (out || '—') : '—';
  const valid = (isRoman && romanValue !== null) || (numeric && Number(raw) >= 1 && Number(raw) <= 3999);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={raw ? (valid ? 'ok' : 'warn') : undefined}>
        {raw ? (valid ? numberText + ' = ' + romanText : uiText(locale, '请输入 1–3999 的数字或罗马数字', 'Enter a number or Roman numeral from 1 to 3999')) : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '数字或罗马数字', 'Number or Roman numeral')}>
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '输入', 'Input')}</span>
              <input className="ws-input mono" value={tool.text} placeholder={uiText(locale, '如 2026 或 MMXXVI', 'e.g. 2026 or MMXXVI')} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '支持双向转换，范围 1–3999', 'Converts both ways, range 1–3999')}</small>
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '转换结果', 'Conversion')}</span>
              <strong className="mono">{valid ? numberText + ' = ' + romanText : '—'}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '数字', 'Number')}</span>
              <strong className="mono">{numberText}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '罗马数字', 'Roman numeral')}</span>
              <strong className="mono">{romanText}</strong>
            </div>
          </div>
          <ResultRow label={uiText(locale, '方向', 'Direction')} value={isRoman ? uiText(locale, '罗马数字 → 数字', 'Roman → number') : numeric ? uiText(locale, '数字 → 罗马数字', 'Number → Roman') : '—'} />
        </Card>
      </Center>
    </>
  );
}
