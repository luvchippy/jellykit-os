'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Random Hex Generator: T5 card with one hex string per row, entropy meta, copy and regenerate. */
export default function RandomHexPage({ locale }: PageProps) {
  const tool = useTool('random-hex', { auto: false });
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
  const bytes = Number(tool.opts.bytes ?? 16);
  const bits = bytes * 8;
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
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'random-hex.txt')} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${lines.length} × ${bytes} ${specText(locale, 'Bytes')} · ${bits} bits · ${bytes * 2} hex ${c.chars}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="bytes" />
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
              <Icon name="wand" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Regenerate')}
            </button>
            <span className="tk-note">{uiText(locale, '每字节 2 个十六进制字符，使用 Web Crypto 安全随机字节', '2 hex characters per byte, from Web Crypto secure random bytes')}</span>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={out ? `${lines.length} × ${bits} bits` : undefined}
          tools={out ? <CopyIconButton onClick={() => void copyAll()} label={copiedAll ? c.copied : c.copy} done={copiedAll} /> : undefined}
        >
          {out ? (
            <div className="ws-result-pad ws-result-stack">
              {lines.map((line, index) => (
                <div
                  className="tk-result-tile tk-result-tile--wide"
                  key={index}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                >
                  <span className="ws-panel-meta" style={{ width: 24, flex: 'none' }}>#{index + 1}</span>
                  <strong className="mono" style={{ fontSize: 17, fontWeight: 700, flex: 1, minWidth: 0, wordBreak: 'break-all', userSelect: 'all' }}>{line}</strong>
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
