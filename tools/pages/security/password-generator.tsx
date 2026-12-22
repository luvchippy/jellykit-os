'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const CHARSET = 81;

/** Password Generator: T5 form + result card with entropy estimate per password and regenerate. */
export default function PasswordGeneratorPage({ locale }: PageProps) {
  const tool = useTool('password-generator', { auto: false });
  const c = wsCopy(locale);
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const [copiedAll, setCopiedAll] = useState(false);
  const optsKey = JSON.stringify(tool.opts);
  useEffect(() => {
    if (!tool.spec) return;
    const timer = window.setTimeout(() => { void tool.run(); }, 100);
    return () => window.clearTimeout(timer);
  }, [tool.spec, optsKey, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out ? out.split('\n').filter(Boolean) : [];
  const length = Number(tool.opts.length ?? 20);
  const bits = Math.round(length * Math.log2(CHARSET));
  const strength = Math.min(100, Math.round((bits / 128) * 100));
  const copyAll = async () => {
    if (!out) return;
    if (await copyText(out)) {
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
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyAll()} disabled={!out}>
          <Icon name={copiedAll ? 'check' : 'copy'} size={14} />{copiedAll ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'passwords.txt')} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${lines.length} × ${length} ${c.chars} · ~${bits} bits` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="length" />
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
              <Icon name="wand" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Regenerate')}
            </button>
            <span className="tk-note">
              {uiText(locale, '字符集 81 个字符（大小写字母、数字、符号，去除易混淆字符）', '81-character alphabet: upper, lower, digits and symbols without ambiguous characters')}
            </span>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={lines.length ? `${lines.length} × ${length} ${c.chars}` : undefined}
          tools={out ? <CopyIconButton onClick={() => void copyAll()} label={copiedAll ? c.copied : c.copy} done={copiedAll} /> : undefined}
        >
          {out ? (
            <div className="ws-result-pad ws-result-stack">
              {lines.map((line, index) => (
                <div className="tk-result-tile tk-result-tile--wide" key={line + index}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong className="mono" style={{ fontSize: 18, fontWeight: 700, flex: 1, minWidth: 0, wordBreak: 'break-all', userSelect: 'all' }}>{line}</strong>
                    <CopyIconButton onClick={() => void copyOne(line, index)} label={copiedIdx === index ? c.copied : c.copy} done={copiedIdx === index} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 6, borderRadius: 6, background: 'var(--surface-2)', overflow: 'hidden' }}>
                      <div style={{ width: `${strength}%`, height: '100%', background: 'var(--success)' }} />
                    </div>
                    <small className="mono" style={{ fontSize: 11 }}>~{bits} bits</small>
                  </div>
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
