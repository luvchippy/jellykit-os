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

/** Random Base64 / Key Generator: T5 card with format switcher (Base64, Base64URL, Hex derived from the same random bytes). */
export default function RandomBase64Page({ locale }: PageProps) {
  const tool = useTool('random-base64', { auto: false });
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
  const bytes = Number(tool.opts.bytes ?? 24);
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
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([displayText], { type: 'text/plain;charset=utf-8' }), `random-${fmt}.txt`)} disabled={!displayText}>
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
        </Card>
        <Card
          title={c.result}
          meta={raw ? `${lines.length} × ${bits} bits` : undefined}
          tools={displayText ? <CopyIconButton onClick={() => void copyAll()} label={copiedAll ? c.copied : c.copy} done={copiedAll} /> : undefined}
        >
          {raw ? (
            <div className="ws-result-pad ws-result-stack">
              {display.map((line, index) => (
                <div
                  className="tk-result-tile tk-result-tile--wide"
                  key={index}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                >
                  <span className="ws-panel-meta" style={{ width: 24, flex: 'none' }}>#{index + 1}</span>
                  <strong className="mono" style={{ fontSize: 16, fontWeight: 700, flex: 1, minWidth: 0, wordBreak: 'break-all', userSelect: 'all' }}>{line}</strong>
                  <CopyIconButton onClick={() => void copyOne(line, index)} label={copiedIdx === index ? c.copied : c.copy} done={copiedIdx === index} />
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
