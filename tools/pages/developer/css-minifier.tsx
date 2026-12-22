'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const bytesOf = (value: string) => new TextEncoder().encode(value).length;
const linesOf = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** CSS minifier: minified output beside the source with a savings breakdown (T3 / T2). */
export default function CssMinifierPage({ locale }: PageProps) {
  const tool = useTool('css-minifier');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('css-minifier')!, locale);
  const out = tool.result?.text ?? '';
  const inBytes = bytesOf(tool.text);
  const outBytes = bytesOf(out);
  const saved = inBytes - outBytes;
  const percent = inBytes > 0 ? Math.round((saved / inBytes) * 100) : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? formatBytes(inBytes) + ' -> ' + formatBytes(outBytes) + ' · ' + percent + '% ' + uiText(locale, '更小', 'smaller') : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Input')}
            meta={linesOf(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <CodeEditor value={tool.text} onChange={tool.setText} language="css" ariaLabel="CSS input" className="ws-code-editor" placeholder={c.inputPlaceholder} />
            </div>
          </WsPanel>
          <WsPanel
            title={title}
            meta={out ? formatBytes(outBytes) : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}><Icon name={tool.copied ? 'check' : 'copy'} size={15} /></button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <CodeEditor value={out} readOnly language="css" ariaLabel="Minified CSS" className="ws-code-editor" wrap />
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '压缩统计', 'Minification')}>
          <ResultRow label={uiText(locale, '输入大小', 'Input size')} value={formatBytes(inBytes)} />
          <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(outBytes)} />
          <ResultRow label={uiText(locale, '节省', 'Saved')} value={formatBytes(saved)} />
          <ResultRow label={uiText(locale, '节省比例', 'Saved ratio')} value={percent + '%'} />
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.emptyResultBody}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
