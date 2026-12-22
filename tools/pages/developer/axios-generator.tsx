'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Axios generator: URL + method in, a ready-to-paste request snippet out (T5). */
export default function AxiosGeneratorPage({ locale }: PageProps) {
  const tool = useTool('axios-generator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const method = String(tool.opts.method ?? 'GET');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? 'Axios · ' + method + ' · ' + out.split('\n').length + ' ' + c.lines : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '请求', 'Request')}>
          <FieldGrid>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{specText(locale, 'URL')}</span>
              <input
                className="ws-input mono"
                type="url"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="https://api.example.com/items"
                spellCheck={false}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="method" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={out ? method : undefined}
          tools={out ? <CopyIconButton onClick={() => void tool.copyResult()} label={tool.copied ? c.copied : c.copy} done={tool.copied} /> : undefined}
        >
          {out ? <pre className="tk-code">{out}</pre> : <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
