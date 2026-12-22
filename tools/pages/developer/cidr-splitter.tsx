'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Subnet splitter: CIDR input and target prefix in, every equal subnet out (T5). */
export default function CidrSplitterPage({ locale }: PageProps) {
  const tool = useTool('cidr-splitter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const raw = tool.result?.text ?? '';
  const invalid = Boolean(raw) && (raw.startsWith('New prefix') || raw.startsWith('Enter'));
  const subnets = raw && !invalid ? raw.split('\n').filter(Boolean) : [];
  const prefix = String(tool.opts.newPrefix ?? '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || invalid ? 'error' : subnets.length ? 'ok' : undefined}>
        {tool.error ? tool.error : invalid ? raw : subnets.length ? subnets.length + ' ' + uiText(locale, '个子网', 'subnets') + ' · /' + prefix : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '网络', 'Network')}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">CIDR</span>
              <input
                className="ws-input mono"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="192.168.1.0/24"
                spellCheck={false}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="newPrefix" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={subnets.length ? subnets.length + ' ' + uiText(locale, '个子网', 'subnets') : undefined}
          tools={subnets.length ? <CopyIconButton onClick={() => void tool.copyResult()} label={tool.copied ? c.copied : c.copy} done={tool.copied} /> : undefined}
        >
          {subnets.length ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile"><span>{uiText(locale, '子网数量', 'Subnets')}</span><strong className="mono">{subnets.length}{subnets.length >= 1024 ? '+' : ''}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '新前缀', 'New prefix')}</span><strong className="mono">/{prefix}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '第一个子网', 'First subnet')}</span><strong className="mono">{subnets[0]}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '最后一个子网', 'Last subnet')}</span><strong className="mono">{subnets[subnets.length - 1]}</strong></div>
              </div>
              <div className="tk-scroll" style={{ borderTop: '1px solid var(--edge)' }}>
                {subnets.map((subnet, i) => <ResultRow key={i} label={'#' + (i + 1)} value={subnet} />)}
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{raw || (tool.busy ? c.running : c.emptyResultBody)}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
