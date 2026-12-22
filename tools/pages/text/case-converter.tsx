'use client';

import { useState } from 'react';
import { copyText } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const LABELS: Record<string, [string, string]> = {
  UPPER: ['大写', 'UPPERCASE'],
  lower: ['小写', 'lowercase'],
  Title: ['标题格式', 'Title case'],
  Sentence: ['句首大写', 'Sentence case'],
  camel: ['camelCase', 'camelCase'],
  snake: ['snake_case', 'snake_case'],
  kebab: ['kebab-case', 'kebab-case'],
};

interface Row { key: string; value: string }

function parseRows(out: string): Row[] {
  const rows: Row[] = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^(UPPER|lower|Title|Sentence|camel|snake|kebab): (.*)$/);
    if (m) rows.push({ key: m[1], value: m[2] });
    else if (rows.length) rows[rows.length - 1].value += '\n' + line;
  }
  return rows;
}

/** Case Converter: input card plus a centred list of every case variant with one-tap copy (T5). */
export default function CaseConverterPage({ locale }: PageProps) {
  const tool = useTool('case-converter');
  const c = wsCopy(locale);
  const [copiedKey, setCopiedKey] = useState('');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows = parseRows(out);
  const formatCount = `${rows.length} ${uiText(locale, '种格式', 'formats')}`;
  const copyRow = async (key: string, value: string) => {
    if (!value) return;
    if (await copyText(value)) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? '' : current)), 1400);
    }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : rows.length ? formatCount : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={specText(locale, 'Text')}
          meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
          bodyClassName="tk-card-body--flush"
        >
          <textarea className="t5-input" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
        </Card>
        <Card title={c.result} meta={rows.length ? formatCount : undefined}>
          {rows.length ? rows.map((row) => {
            const [zh, en] = LABELS[row.key] ?? [row.key, row.key];
            return (
              <div className="t5-row" key={row.key}>
                <span className="t5-algo">{uiText(locale, zh, en)}</span>
                <span className="t5-hash" style={{ whiteSpace: 'pre-wrap' }}>{row.value || '—'}</span>
                <CopyIconButton onClick={() => void copyRow(row.key, row.value)} label={copiedKey === row.key ? c.copied : c.copy} done={copiedKey === row.key} disabled={!row.value} />
              </div>
            );
          }) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
