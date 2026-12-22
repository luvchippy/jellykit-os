'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Mock CSV Generator: row count field, table preview and raw CSV (T5). */
export default function MockCsvPage({ locale }: PageProps) {
  const tool = useTool('mock-csv', { auto: false });
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!tool.spec) return;
    const timer = window.setTimeout(() => { void tool.run(); }, 140);
    return () => window.clearTimeout(timer);
  }, [tool.spec, tool.run]);

  const out = tool.result?.text ?? '';
  const rows = useMemo(() => (out ? out.trim().split(/\r?\n/).map((line) => line.split(',')) : []), [out]);

  const copy = async () => {
    if (!out) return;
    const ok = await tool.copyResult();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('mock-csv')!, locale);
  const header = rows[0] ?? [];
  const body = rows.slice(1);
  const shown = body.slice(0, 200);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? body.length + ' ' + uiText(locale, '行', 'rows') + ' · ' + out.length + ' ' + c.chars : c.emptyResultTitle}
      </ToolStatus>
      <Center wide>
        <Card
          title={uiText(locale, '数据集', 'Dataset')}
          tools={tool.text || tool.opts ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <p className="tk-note" style={{ padding: '0 16px 14px' }}>{uiText(locale, '当前列：id、name、email、active。每次调整行数会重新生成。', 'Current columns: id, name, email, active. The dataset is regenerated whenever the row count changes.')}</p>
        </Card>
        <Card
          title={title}
          meta={out ? body.length + ' ' + uiText(locale, '行', 'rows') : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {!out ? (
            <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
          ) : (
            <>
              <div className="json-table-wrap" style={{ maxHeight: 380 }}>
                <table className="json-table">
                  <thead>
                    <tr>{header.map((cell, index) => <th key={index}>{cell}</th>)}</tr>
                  </thead>
                  <tbody>
                    {shown.map((row, r) => (
                      <tr key={r}>
                        {header.map((_, i) => <td key={i}>{row[i] ?? ''}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {body.length > shown.length ? (
                <p className="tk-note" style={{ padding: '0 16px 12px' }}>{uiText(locale, '预览前 200 行，完整数据请复制或导出。', 'Previewing the first 200 rows; copy or export for the full data.')}</p>
              ) : null}
              <details className="tk-note" style={{ padding: '0 16px 14px' }}>
                <summary>{uiText(locale, '原始 CSV', 'Raw CSV')}</summary>
                <ResultPre>{out}</ResultPre>
              </details>
            </>
          )}
        </Card>
      </Center>
    </>
  );
}
