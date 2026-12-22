'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** XML Validator: one XML editor and a rail that reports validity and document structure (T3). */
export default function XmlValidatorPage({ locale }: PageProps) {
  const tool = useTool('xml-validator');
  const c = wsCopy(locale);
  const info = useMemo(() => {
    if (typeof DOMParser === 'undefined' || !tool.text.trim()) return { root: '', elements: 0 };
    try {
      const doc = new DOMParser().parseFromString(tool.text, 'application/xml');
      if (doc.querySelector('parsererror')) return { root: '', elements: 0 };
      return { root: doc.documentElement.tagName, elements: doc.getElementsByTagName('*').length };
    } catch {
      return { root: '', elements: 0 };
    }
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('xml-validator')!, locale);
  const out = tool.result?.text ?? '';
  const valid = out === 'Valid XML';
  const invalid = Boolean(out) && !valid;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false} />
      <ToolStatus tone={tool.error || invalid ? 'error' : valid ? 'ok' : undefined}>
        {tool.error ? tool.error : valid ? uiText(locale, 'XML 格式正确', 'Valid XML') : invalid ? uiText(locale, 'XML 格式错误', 'Invalid XML') : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title="XML"
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="xml" placeholder={c.inputPlaceholder} ariaLabel="XML" className="ws-code-editor" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '校验结果', 'Validation')}>
          <div className="tk-result-tile">
            <span>XML</span>
            <strong>{tool.text.trim() ? (valid ? uiText(locale, '格式正确', 'Valid XML') : invalid ? uiText(locale, '格式错误', 'Invalid XML') : c.running) : uiText(locale, '等待输入', 'Waiting for input')}</strong>
          </div>
          {invalid ? (
            <pre className="tk-pre" style={{ padding: 0, marginTop: 10, fontSize: 12, maxHeight: 240, overflow: 'auto' }}>{out}</pre>
          ) : null}
        </WsSection>
        {valid ? (
          <WsSection title={uiText(locale, '文档结构', 'Structure')}>
            <ResultRow label={uiText(locale, '根元素', 'Root element')} value={info.root || '—'} />
            <ResultRow label={uiText(locale, '元素数量', 'Elements')} value={String(info.elements)} />
          </WsSection>
        ) : null}
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{c.lines}</span><strong>{lines(tool.text)}</strong></div>
            <div className="wc-stat"><span>{c.chars}</span><strong>{tool.text.length}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.localStatus}</p>
        </WsSection>
      </WsAside>
    </>
  );
}