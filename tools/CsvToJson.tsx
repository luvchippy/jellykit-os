'use client';

import { useMemo, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function CsvToJson({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const [input, setInput] = useState('name,role\nAda,engineer\nGrace,admiral');
  const [hasHeader, setHasHeader] = useState(true);
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => parseCsv(input), [input]);
  const data = hasHeader && rows.length > 0
    ? rows.slice(1).map((r) => Object.fromEntries(rows[0].map((h, i) => [h.trim() || 'col' + i, r[i] ?? ''])))
    : rows;
  const output = JSON.stringify(data, null, 2);
  const lineCount = (value: string) => (value ? value.split(/\n/).length : 0);

  const copy = async () => {
    await copyText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([output], { type: 'application/json' }), 'data.json')}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone="ok" aria-hidden />{rows.length} {uiText(locale, '行', 'rows')} · {data.length ?? 0} {uiText(locale, '条记录', 'records')}</WorkspaceStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel title="CSV" meta={`${lineCount(input)} ${c.lines}`} tools={<button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => setInput('')}><Icon name="trash" size={15} /></button>}>
            <textarea className="ws-textarea" aria-label="CSV" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel title={c.result} meta={`${lineCount(output)} ${c.lines}`} tools={<button className="ws-icon-btn" type="button" title={c.copy} aria-label={c.copy} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={15} /></button>}>
            <textarea className="ws-textarea" readOnly aria-label={c.result} value={output} spellCheck={false} wrap="off" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <WsSwitch checked={hasHeader} onChange={setHasHeader} label={uiText(locale, '首行是表头', 'First row is a header')} hint={uiText(locale, '用第一行作为 JSON 字段名', 'Use the first row as JSON keys')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}</button>
          <button className="btn ws-btn-full" type="button" onClick={() => downloadBlob(new Blob([output], { type: 'application/json' }), 'data.json')}><Icon name="download" size={14} />{c.export}</button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">csv-to-json</dd></div><div><dt>{c.inputType}</dt><dd>CSV</dd></div><div><dt>{c.outputType}</dt><dd>JSON</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
