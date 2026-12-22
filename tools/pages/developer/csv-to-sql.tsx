'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** CSV to SQL: CSV rows on the left, generated INSERT statements on the right, table name in the rail (T2). */
export default function CsvToSqlPage({ locale }: PageProps) {
  const tool = useTool('csv-to-sql');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-to-sql')!, locale);
  const out = tool.result?.text ?? '';
  const dataLines = tool.text.trim() ? tool.text.trim().split(/\r?\n/) : [];
  const columns = dataLines[0] ? dataLines[0].split(',').length : 0;
  const rows = Math.max(0, dataLines.length - 1);
  const statements = out ? out.split('\n').filter(Boolean).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? rows + ' ' + specText(locale, 'Rows') + ' -> ' + statements + ' INSERT' : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="CSV"
            meta={dataLines.length + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <CodeEditor value={tool.text} onChange={tool.setText} language="text" ariaLabel="CSV input" className="ws-code-editor" placeholder={c.inputPlaceholder} />
            </div>
          </WsPanel>
          <WsPanel
            title={title}
            meta={statements ? statements + ' INSERT' : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}><Icon name={tool.copied ? 'check' : 'copy'} size={15} /></button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <CodeEditor value={out} readOnly language="sql" ariaLabel="SQL output" className="ws-code-editor" />
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '表', 'Table')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="table" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <ResultRow label={specText(locale, 'Rows')} value={rows} />
          <ResultRow label={specText(locale, 'Columns')} value={columns} />
          <ResultRow label="INSERT" value={statements} />
        </WsSection>
      </WsAside>
    </>
  );
}
