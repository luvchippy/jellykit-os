'use client';

import { useEffect, useMemo, useState } from 'react';
import { copyText, downloadBlob } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

let v7LastMs = 0;
let v7Seq = 0;

/** RFC 9562 UUIDv7: 48-bit unix ms + 12-bit sequence + 62 random bits. */
function uuidv7(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const now = Date.now();
  if (now === v7LastMs) {
    v7Seq = (v7Seq + 1) & 0xfff;
  } else {
    v7LastMs = now;
    v7Seq = ((bytes[6] & 0x0f) << 8) | bytes[7];
  }
  bytes[0] = Math.floor(now / 2 ** 40) & 0xff;
  bytes[1] = Math.floor(now / 2 ** 32) & 0xff;
  bytes[2] = Math.floor(now / 2 ** 24) & 0xff;
  bytes[3] = Math.floor(now / 2 ** 16) & 0xff;
  bytes[4] = Math.floor(now / 2 ** 8) & 0xff;
  bytes[5] = now & 0xff;
  bytes[6] = 0x70 | ((v7Seq >> 8) & 0x0f);
  bytes[7] = v7Seq & 0xff;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

/** UUID Generator: count field, v4/v7/both switch and a regenerate action; v7 is built locally (T5). */
export default function UuidGeneratorPage({ locale }: PageProps) {
  const tool = useTool('uuid-generator');
  const c = wsCopy(locale);
  const [mode, setMode] = useState<'v4' | 'v7' | 'both'>('v4');
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (tool.spec) void tool.run();
  }, [tool.spec, tool.run]);
  const count = Math.min(100, Math.max(1, Number(tool.opts.count ?? 5) || 5));
  const v7 = useMemo(() => (mode === 'v4' ? '' : Array.from({ length: count }, () => uuidv7()).join('\n')), [mode, count, nonce]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('uuid-generator')!, locale);
  const v4 = tool.result?.text ?? '';
  const out = mode === 'v4' ? v4 : mode === 'v7' ? v7 : [v4, v7].filter(Boolean).join('\n');
  const outLines = out ? out.split('\n').filter(Boolean).length : 0;
  const copy = async () => {
    if (!out) return;
    const ok = await copyText(out);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportOut = () => {
    if (out) downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'uuids.txt');
  };
  const regen = () => {
    setNonce((n) => n + 1);
    void tool.run();
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" onClick={regen} disabled={tool.busy}>
          <Icon name="sparkles" size={14} />{uiText(locale, '重新生成', 'Regenerate')}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy()} disabled={!out}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportOut} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? outLines + ' ' + uiText(locale, '个 UUID', 'UUIDs') : c.running}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '选项', 'Options')}>
          <div className="tk-form">
            <FieldControl tool={tool} locale={locale} name="count" />
            <div className="ws-field">
              <span className="ws-field-label">{uiText(locale, '版本', 'Version')}</span>
              <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '版本', 'Version')}>
                <button type="button" role="radio" aria-checked={mode === 'v4'} data-on={mode === 'v4'} className="ws-seg-btn" onClick={() => setMode('v4')}>v4</button>
                <button type="button" role="radio" aria-checked={mode === 'v7'} data-on={mode === 'v7'} className="ws-seg-btn" onClick={() => setMode('v7')}>v7</button>
                <button type="button" role="radio" aria-checked={mode === 'both'} data-on={mode === 'both'} className="ws-seg-btn" onClick={() => setMode('both')}>{uiText(locale, '两者', 'Both')}</button>
              </div>
            </div>
          </div>
        </Card>
        <Card title={c.result} meta={outLines + ' ' + uiText(locale, '个 UUID', 'UUIDs')} bodyClassName="tk-card-body--flush">
          {out ? <ResultPre>{out}</ResultPre> : <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>}
        </Card>
      </Center>
    </>
  );
}