'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseIpv4Int(value: string): number | null {
  const parts = value.trim().split('.');
  if (parts.length !== 4) return null;
  let out = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n > 255) return null;
    out = out * 256 + n;
  }
  return out;
}

function intToIp(value: number): string {
  return [Math.floor(value / 16777216) % 256, Math.floor(value / 65536) % 256, Math.floor(value / 256) % 256, value % 256].join('.');
}

function rangeToCidr(start: number, end: number): string[] {
  const out: string[] = [];
  let cur = start;
  while (cur <= end) {
    let zeros = 0;
    if (cur === 0) zeros = 32;
    else {
      let x = cur;
      while (x % 2 === 0) {
        x /= 2;
        zeros += 1;
      }
    }
    let hostBits = Math.min(zeros, 32);
    while (hostBits > 0 && cur + Math.pow(2, hostBits) - 1 > end) hostBits -= 1;
    out.push(intToIp(cur) + '/' + (32 - hostBits));
    cur += Math.pow(2, hostBits);
  }
  return out;
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="tk-result-tile">
      <span>{label}</span>
      <strong className="mono">{value}</strong>
    </div>
  );
}

/** IP Range to CIDR: minimal CIDR cover computed locally, with engine note (T5). */
export default function IpRangeToCidrPage({ locale }: PageProps) {
  const tool = useTool('ip-range-to-cidr');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  const range = useMemo(() => {
    const parts = tool.text.trim().split(/\s*-\s*|\s+to\s+/i);
    if (parts.length !== 2) return null;
    const start = parseIpv4Int(parts[0]);
    const end = parseIpv4Int(parts[1]);
    if (start === null || end === null || end < start) return null;
    const blocks = rangeToCidr(start, end);
    return { start, end, blocks, total: end - start + 1, text: blocks.join('\n') };
  }, [tool.text]);

  const copyList = async () => {
    if (!range) return;
    const ok = await copyText(range.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!range} onClick={() => void copyList()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!range} onClick={() => range && downloadBlob(new Blob([range.text], { type: 'text/plain;charset=utf-8' }), 'cidr-blocks.txt')}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={!tool.text.trim() ? undefined : range ? 'ok' : 'error'}>
        {!tool.text.trim() ? c.inputPlaceholder : range ? range.blocks.length + ' CIDR · ' + range.total + ' ' + uiText(locale, '个地址', 'addresses') : uiText(locale, '请输入有效范围，例如 192.168.1.0 - 192.168.1.255', 'Enter a valid range, e.g. 192.168.1.0 - 192.168.1.255')}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, 'IP 范围', 'IP range')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '起始 - 结束', 'Start - end')}</span>
              <input
                className="ws-input mono"
                type="text"
                placeholder="192.168.1.0 - 192.168.1.255"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={range ? range.blocks.length + ' ' + uiText(locale, '个 CIDR 块', 'CIDR blocks') : undefined}>
          {!range ? (
            <div className="tk-empty-hint">{uiText(locale, '输入 IPv4 起止地址，用 - 连接。', 'Enter IPv4 start and end addresses separated by -.')}</div>
          ) : (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid">
                  <Tile label={uiText(locale, '起始地址', 'Start address')} value={intToIp(range.start)} />
                  <Tile label={uiText(locale, '结束地址', 'End address')} value={intToIp(range.end)} />
                  <Tile label={uiText(locale, '地址总数', 'Total addresses')} value={String(range.total)} />
                  <Tile label={uiText(locale, 'CIDR 块数', 'CIDR blocks')} value={String(range.blocks.length)} />
                </div>
              </div>
              <ResultPre>{range.text}</ResultPre>
              {tool.result?.text ? <p className="tk-note" style={{ padding: '10px 16px 14px' }}>{uiText(locale, '引擎结果：', 'Engine result: ')}{tool.result.text}</p> : null}
            </>
          )}
        </Card>
      </Center>
    </>
  );
}
