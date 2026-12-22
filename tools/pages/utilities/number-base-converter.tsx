'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** Number Base Converter: bin/oct/dec/hex from the spec plus any radix 2–36 (T5). */
export default function NumberBaseConverterPage({ locale }: PageProps) {
  const tool = useTool('number-base-converter');
  const c = wsCopy(locale);
  const [base, setBase] = useState('36');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const value = Number(tool.text);
  const valid = tool.text.trim() !== '' && Number.isFinite(value);
  const baseNum = Math.trunc(Number(base));
  const baseOk = base.trim() !== '' && Number.isFinite(baseNum) && baseNum >= 2 && baseNum <= 36;
  let custom = '—';
  if (valid && baseOk) {
    try {
      custom = value.toString(baseNum).toUpperCase();
    } catch {
      custom = '—';
    }
  }
  const help = uiText(locale, '请输入有效的数值（支持 0x、0b、0o 前缀）', 'Enter a valid number (0x, 0b, 0o prefixes supported)');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' || (out && !valid) ? 'warn' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : out && !valid ? help : valid && out ? tool.text + ' → bin ' + (map.bin ?? '') + ' · hex ' + (map.hex ?? '') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '数值与进制', 'Value & radix')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.reset(); setBase('36'); }}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input mono" type="text" inputMode="decimal" placeholder="255 或 0xFF" value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '支持十进制、0x 十六进制、0b 二进制、0o 八进制', 'Decimal, 0x hex, 0b binary and 0o octal are accepted')}</small>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '目标进制 (2–36)', 'Target base (2–36)')}</span>
              <input className="ws-input" type="number" min={2} max={36} step={1} value={base} onChange={(e) => setBase(e.target.value)} />
              {!baseOk ? <small>{uiText(locale, '进制范围是 2 到 36', 'Base must be between 2 and 36')}</small> : null}
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={valid ? tool.text : undefined}>
          {valid && out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '任意进制', 'Any base')} · {uiText(locale, '基数', 'base')} {baseOk ? baseNum : '—'}</span>
                <strong className="mono" style={{ fontSize: 24, wordBreak: 'break-all' }}>{custom}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '二进制', 'Binary')}</span>
                <strong className="mono" style={{ fontSize: 16, wordBreak: 'break-all' }}>{map.bin ?? '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '八进制', 'Octal')}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{map.oct ?? '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '十进制', 'Decimal')}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{map.dec ?? '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '十六进制', 'Hexadecimal')}</span>
                <strong className="mono" style={{ fontSize: 16, wordBreak: 'break-all' }}>{map.hex ?? '—'}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out && !valid ? help : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
