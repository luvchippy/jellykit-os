'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Fmt = 'base64' | 'base64url' | 'hex';
const FORMATS: { value: Fmt; label: string }[] = [
  { value: 'base64', label: 'Base64' },
  { value: 'base64url', label: 'Base64URL' },
  { value: 'hex', label: 'Hex' },
];

function convert(line: string, fmt: Fmt): string {
  try {
    if (fmt === 'base64url') return line.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (fmt === 'hex') {
      let out = '';
      for (const ch of atob(line)) out += ch.charCodeAt(0).toString(16).padStart(2, '0');
      return out;
    }
  } catch {
    return line;
  }
  return line;
}

/** Secret Key Generator: T5 tile card with 256-bit keys in Base64, Base64URL or Hex. */
export default function SecretGeneratorPage({ locale }: PageProps) {
  const tool = useTool('secret-generator', { auto: false });
  const c = wsCopy(locale);
  const [fmt, setFmt] = useState<Fmt>('base64');
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const [copiedAll, setCopiedAll] = useState(false);
  const optsKey = JSON.stringify(tool.opts);
  useEffect(() => {
    if (!tool.spec) return;
    const timer = window.setTimeout(() => { void tool.run(); }, 100);
    return () => window.clearTimeout(timer);
  }, [tool.spec, optsKey, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const raw = tool.result?.text ?? '';
  const lines = raw ? raw.split('\n').filter(Boolean) : [];
  const display = lines.map((line) => convert(line, fmt));
  const displayText = display.join('\n');
  const bytes = Number(tool.opts.bytes ?? 32);
  const bits = bytes * 8;
  const copyAll = async () => {
    if (!displayText) return;
    if (await copyText(displayText)) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1400);
    }
  };
  const copyOne = async (value: string, index: number) => {
    if (await copyText(value)) {
      setCopiedIdx(index);
      window.setTimeout(() => setCopiedIdx(-1), 1200);
    }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
          <Icon name="wand" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Regenerate')}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyAll()} disabled={!displayText}>
          <Icon name={copiedAll ? 'check' : 'copy'} size={14} />{copiedAll ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([displayText], { type: 'text/plain;charset=utf-8' }), `secrets-${fmt}.txt`)} disabled={!displayText}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : raw ? 'ok' : undefined}>
        {tool.error ? tool.error : raw ? `${lines.length} × ${bytes} ${specText(locale, 'Bytes')} · ${bits} bits` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="bytes" />
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <div style={{ padding: '0 16px 16px' }}>
            <span className="ws-field-label">{specText(locale, 'Format')}</span>
            <div className="ws-seg" style={{ marginTop: 6 }}>
              {FORMATS.map((option) => (
                <button key={option.value} type="button" className="ws-seg-btn" data-on={fmt === option.value} onClick={() => setFmt(option.value)}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
              <Icon name="wand" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Regenerate')}
            </button>
            <span className="tk-note">{uiText(locale, '默认 32 字节 = 256 位；Hex / Base64URL 由同一密钥在本机转换。', 'Default 32 bytes = 256 bits; Hex / Base64URL are converted locally from the same key.')}</span>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={raw ? `${lines.length} × ${bits} bits` : undefined}
          tools={displayText ? <CopyIconButton onClick={() => void copyAll()} label={copiedAll ? c.copied : c.copy} done={copiedAll} /> : undefined}
        >
          {raw ? (
            <div className="ws-result-pad ws-result-stack">
              {display.map((line, index) => (
                <div className="tk-result-tile tk-result-tile--wide" key={index}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span>{uiText(locale, '密钥', 'Key')} #{index + 1} · {bits} bits</span>
                    <CopyIconButton onClick={() => void copyOne(line, index)} label={copiedIdx === index ? c.copied : c.copy} done={copiedIdx === index} />
                  </div>
                  <strong className="mono" style={{ fontSize: 15, fontWeight: 700, wordBreak: 'break-all', userSelect: 'all' }}>{line}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
