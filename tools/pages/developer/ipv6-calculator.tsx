'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseIpv6(raw: string): bigint | null {
  let text = raw.trim().toLowerCase();
  if (!text) return null;
  const zone = text.indexOf('%');
  if (zone >= 0) text = text.slice(0, zone);
  const embedded = text.match(/^(.*:)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (embedded) {
    const octets = embedded[2].split('.').map(Number);
    if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    text = embedded[1] + ((octets[0] << 8) | octets[1]).toString(16) + ':' + ((octets[2] << 8) | octets[3]).toString(16);
  }
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const valid = (parts: string[]) => parts.every((part) => /^[0-9a-f]{1,4}$/.test(part));
  if (!valid(left) || !valid(right)) return null;
  if (halves.length === 1) {
    if (left.length !== 8) return null;
  } else if (left.length + right.length >= 8) {
    return null;
  }
  const groups = halves.length === 1 ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
  if (groups.length !== 8) return null;
  let value = 0n;
  for (const group of groups) value = (value << 16n) | BigInt(parseInt(group, 16));
  return value;
}

function groupsOf(value: bigint): string[] {
  const out: string[] = [];
  let v = value;
  for (let i = 0; i < 8; i += 1) {
    out.unshift((v & 0xffffn).toString(16));
    v >>= 16n;
  }
  return out;
}

const expandIpv6 = (value: bigint) => groupsOf(value).map((group) => group.padStart(4, '0')).join(':');

function compressIpv6(value: bigint): string {
  if (value === 0n) return '::';
  if (value >> 32n === 0xffffn) {
    const ipv4 = [Number((value >> 24n) & 0xffn), Number((value >> 16n) & 0xffn), Number((value >> 8n) & 0xffn), Number(value & 0xffn)].join('.');
    return '::ffff:' + ipv4;
  }
  const groups = groupsOf(value);
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i += 1) {
    if (groups[i] === '0') {
      if (curStart < 0) curStart = i;
      curLen += 1;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }
  if (bestLen >= 2) return groups.slice(0, bestStart).join(':') + '::' + groups.slice(bestStart + bestLen).join(':');
  return groups.join(':');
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

/** IPv6 Calculator: compress, expand and analyse an address and prefix (T5). */
export default function Ipv6CalculatorPage({ locale }: PageProps) {
  const tool = useTool('ipv6-calculator');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  const analysis = useMemo(() => {
    const raw = tool.text.trim();
    if (!raw) return null;
    const slash = raw.indexOf('/');
    const addrPart = slash >= 0 ? raw.slice(0, slash) : raw;
    const prefixPart = slash >= 0 ? raw.slice(slash + 1).trim() : '';
    let prefix: number | null = null;
    if (slash >= 0) {
      if (!/^\d{1,3}$/.test(prefixPart)) return null;
      prefix = Number(prefixPart);
      if (prefix < 0 || prefix > 128) return null;
    }
    const value = parseIpv6(addrPart);
    if (value === null) return null;
    const p = prefix ?? 128;
    const hostBits = 128n - BigInt(p);
    const all = (1n << 128n) - 1n;
    const mask = hostBits === 0n ? all : all ^ ((1n << hostBits) - 1n);
    const network = value & mask;
    const last = network | ((1n << hostBits) - 1n);
    return {
      expanded: expandIpv6(value),
      compressed: compressIpv6(value),
      prefix,
      network: compressIpv6(network) + '/' + p,
      last: compressIpv6(last) + '/' + p,
      count: (1n << hostBits).toString(),
      summary: [
        'compressed: ' + compressIpv6(value),
        'expanded: ' + expandIpv6(value),
        'prefix: ' + (prefix === null ? '—' : p),
        'network: ' + compressIpv6(network) + '/' + p,
        'last: ' + compressIpv6(last) + '/' + p,
        'addresses: ' + (1n << hostBits).toString(),
      ].join('\n'),
    };
  }, [tool.text]);

  const copy = async () => {
    if (!analysis) return;
    const ok = await copyText(analysis.summary);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!analysis} onClick={() => void copy()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!analysis} onClick={() => analysis && downloadBlob(new Blob([analysis.summary], { type: 'text/plain;charset=utf-8' }), 'ipv6.txt')}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={!tool.text.trim() ? undefined : analysis ? 'ok' : 'error'}>
        {!tool.text.trim() ? c.inputPlaceholder : analysis ? analysis.compressed + (analysis.prefix === null ? '' : '/' + analysis.prefix) : uiText(locale, '请输入有效的 IPv6 地址，例如 2001:db8::1/64', 'Enter a valid IPv6 address, e.g. 2001:db8::1/64')}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, 'IPv6 地址', 'IPv6 address')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '地址 / 前缀', 'Address / prefix')}</span>
              <input
                className="ws-input mono"
                type="text"
                placeholder="2001:db8::1/64"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={analysis ? uiText(locale, '压缩 · 展开 · 前缀分析', 'Compressed · expanded · prefix') : undefined}>
          {!analysis ? (
            <div className="tk-empty-hint">{uiText(locale, '输入 IPv6 地址，可带 /0–/128 前缀。', 'Enter an IPv6 address, optionally with a /0–/128 prefix.')}</div>
          ) : (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid">
                  <Tile label={uiText(locale, '压缩形式', 'Compressed')} value={analysis.compressed} />
                  <Tile label={uiText(locale, '前缀', 'Prefix')} value={analysis.prefix === null ? '—' : '/' + analysis.prefix} />
                  <Tile label={uiText(locale, '网络地址', 'Network')} value={analysis.network} />
                  <Tile label={uiText(locale, '最后地址', 'Last address')} value={analysis.last} />
                  <Tile label={uiText(locale, '地址总数', 'Total addresses')} value={analysis.count} wide />
                  <Tile label={uiText(locale, '展开形式', 'Expanded')} value={analysis.expanded} wide />
                </div>
              </div>
              <details className="tk-note" style={{ padding: '0 16px 14px' }}>
                <summary>{uiText(locale, '引擎原始输出', 'Raw engine output')}</summary>
                <ResultPre>{tool.result?.text ?? tool.error ?? '—'}</ResultPre>
              </details>
            </>
          )}
        </Card>
      </Center>
    </>
  );
}
