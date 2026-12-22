'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** YAML Formatter: YAML editor plus formatted output and a validation/size rail (T2). */
export default function YamlFormatterPage({ locale }: PageProps) {
  const tool = useTool('yaml-formatter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('yaml-formatter')!, locale);
  const out = tool.result?.text ?? '';
  const failed = tool.result?.tone === 'error' || Boolean(tool.error);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={!failed} export={!failed} />
      <ToolStatus tone={tool.error || failed ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : failed ? out : out ? lines(tool.text) + ' → ' + lines(out) + ' ' + c.lines : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="YAML"
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="yaml" placeholder={c.inputPlaceholder} ariaLabel="YAML" className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={failed ? undefined : lines(out) + ' ' + c.lines}
            tools={out && !failed ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {failed ? (
              <div className="ws-result-pad"><pre className="tk-pre" style={{ padding: 0 }}>{out}</pre></div>
            ) : out ? (
              <CodeEditor value={out} language="yaml" readOnly wrap className="ws-code-editor" ariaLabel={title} />
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '状态', 'Status')}>
          <div className="tk-result-tile">
            <span>YAML</span>
            <strong>{tool.text.trim() ? (failed ? uiText(locale, '格式错误', 'Invalid YAML') : out ? uiText(locale, '格式正确', 'Valid YAML') : c.running) : uiText(locale, '等待输入', 'Waiting for input')}</strong>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{c.input} · {c.lines}</span><strong>{lines(tool.text)}</strong></div>
            <div className="wc-stat"><span>{c.result} · {c.lines}</span><strong>{lines(out)}</strong></div>
            <div className="wc-stat"><span>{c.input} · {c.chars}</span><strong>{tool.text.length}</strong></div>
            <div className="wc-stat"><span>{c.result} · {c.chars}</span><strong>{out.length}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.localStatus}</p>
        </WsSection>
      </WsAside>
    </>
  );
}