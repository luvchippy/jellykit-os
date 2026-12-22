'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseIpv4(value: string): number[] | null {
  const parts = value.trim().split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : NaN));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

function Tile({ label, value, wide = false, small }: { label: string; value: string; wide?: boolean; small?: string }) {
  return (
    <div className={'tk-result-tile' + (wide ? ' tk-result-tile--wide' : '')}>
      <span>{label}</span>
      <strong className="mono" style={wide ? { fontSize: 15, wordBreak: 'break-all' } : undefined}>{value}</strong>
      {small ? <small className="mono">{small}</small> : null}
    </div>
  );
}

/** IP Address Converter: one IPv4 field and four representations (T5). */
export default function IpConverterPage({ locale }: PageProps) {
  const tool = useTool('ip-converter');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState('');
  const ip = tool.text.trim();
  const parsed = useMemo(() => parseIpv4(ip), [ip]);
  const derived = useMemo(() => {
    if (!parsed) return null;
    const [a, b, d, e] = parsed;
    const int = ((a << 24) | (b << 16) | (d << 8) | e) >>> 0;
    const lines = (tool.result?.text ?? '').split('\n');
    const pick = (prefix: string) => {
      const line = lines.find((item) => item.startsWith(prefix));
      return line ? line.slice(prefix.length) : '';
    };
    return {
      decimal: pick('decimal: ') || String(int),
      hex: pick('hex: ') || '0x' + int.toString(16).padStart(8, '0'),
      binary: pick('binary: ') || int.toString(2).padStart(32, '0'),
      mapped: '::ffff:' + ip,
      mappedHex: '::ffff:' + ((a << 8) | b).toString(16) + ':' + ((d << 8) | e).toString(16),
    };
  }, [parsed, ip, tool.result?.text]);

  const copy = async (value: string) => {
    if (!value) return;
    const ok = await copyText(value);
    if (ok) {
      setCopied('all');
      window.setTimeout(() => setCopied(''), 1400);
    }
  };
  const fullText = derived
    ? ['decimal: ' + derived.decimal, 'hex: ' + derived.hex, 'binary: ' + derived.binary, 'ipv4-mapped-ipv6: ' + derived.mapped + ' (' + derived.mappedHex + ')'].join('\n')
    : '';

  if (!tool.spec) return <ToolLoading />;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!fullText} onClick={() => void copy(fullText)}>
          <Icon name={copied === 'all' ? 'check' : 'copy'} size={14} />{copied === 'all' ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!fullText} onClick={() => downloadBlob(new Blob([fullText], { type: 'text/plain;charset=utf-8' }), 'ip-converter.txt')}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={!ip ? undefined : parsed ? 'ok' : 'error'}>
        {!ip ? c.inputPlaceholder : parsed ? ip + ' → ' + (derived?.decimal ?? '') : uiText(locale, '请输入有效的 IPv4 地址', 'Enter a valid IPv4 address')}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, 'IPv4 地址', 'IPv4 address')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, 'IPv4 地址', 'IPv4 address')}</span>
              <input
                className="ws-input mono"
                type="text"
                inputMode="decimal"
                placeholder="192.168.1.10"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={parsed ? uiText(locale, '4 种表示', '4 representations') : undefined}>
          {!parsed ? (
            <div className="tk-empty-hint">
              {ip ? uiText(locale, '请输入有效的 IPv4 地址，例如 192.168.1.10', 'Enter a valid IPv4 address, e.g. 192.168.1.10') : c.emptyResultBody}
            </div>
          ) : (
            <div style={{ padding: 16 }}>
              <div className="tk-result-grid">
                <Tile label={uiText(locale, '十进制整数', 'Decimal integer')} value={derived!.decimal} />
                <Tile label={uiText(locale, '十六进制', 'Hexadecimal')} value={derived!.hex} />
                <Tile label={uiText(locale, '二进制（32 位）', 'Binary (32-bit)')} value={derived!.binary} wide />
                <Tile label={uiText(locale, 'IPv4 映射 IPv6', 'IPv4-mapped IPv6')} value={derived!.mapped} small={derived!.mappedHex} wide />
              </div>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
