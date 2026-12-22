'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** YAML / JSON Converter: syntax-aware editors on both sides, direction switch and result reuse (T2). */
export default function YamlJsonPage({ locale }: PageProps) {
  const tool = useTool('yaml-json');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('yaml-json')!, locale);
  const mode = String(tool.opts.mode ?? 'yaml2json');
  const out = tool.result?.text ?? '';
  const failed = tool.result?.tone === 'error' || Boolean(tool.error);
  const inputLang = mode === 'json2yaml' ? 'json' : 'yaml';
  const outputLang = mode === 'json2yaml' ? 'yaml' : 'json';
  const inputTitle = mode === 'yaml2json' ? 'YAML' : 'JSON';
  const outputTitle = mode === 'yaml2json' ? 'JSON' : 'YAML';
  const direction = specText(locale, mode === 'yaml2json' ? 'YAML to JSON' : 'JSON to YAML');
  const useOutput = () => {
    if (!out || failed) return;
    tool.setOpt('mode', mode === 'yaml2json' ? 'json2yaml' : 'yaml2json');
    tool.setText(out);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={!failed} export={!failed} />
      <ToolStatus tone={tool.error || failed ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : failed ? out : out ? direction + ' · ' + lines(out) + ' ' + c.lines : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={inputTitle}
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language={inputLang} placeholder={c.inputPlaceholder} ariaLabel={inputTitle} className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={outputTitle}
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
              <CodeEditor value={out} language={outputLang} readOnly wrap className="ws-code-editor" ariaLabel={outputTitle} />
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={title}>
          <FieldControl tool={tool} locale={locale} name="mode" />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out || failed} onClick={useOutput}>
            <Icon name="arrow-right" size={14} />{uiText(locale, '把结果作为输入', 'Use result as input')}
          </button>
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