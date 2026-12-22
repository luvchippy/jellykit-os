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

/** XML Formatter: source and formatted XML side by side with well-formedness and size stats (T2). */
export default function XmlFormatterPage({ locale }: PageProps) {
  const tool = useTool('xml-formatter');
  const c = wsCopy(locale);
  const check = useMemo(() => {
    if (typeof DOMParser === 'undefined' || !tool.text.trim()) return { ok: true, elements: 0, root: '', error: '' };
    try {
      const doc = new DOMParser().parseFromString(tool.text, 'application/xml');
      const err = doc.querySelector('parsererror');
      if (err) return { ok: false, elements: 0, root: '', error: (err.textContent ?? '').trim().slice(0, 260) || 'Parse error' };
      return { ok: true, elements: doc.getElementsByTagName('*').length, root: doc.documentElement.tagName, error: '' };
    } catch (e) {
      return { ok: false, elements: 0, root: '', error: e instanceof Error ? e.message : String(e) };
    }
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('xml-formatter')!, locale);
  const out = tool.result?.text ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? (check.ok ? 'ok' : 'warn') : undefined}>
        {tool.error ? tool.error : out ? lines(tool.text) + ' → ' + lines(out) + ' ' + c.lines + (check.ok ? '' : ' · ' + uiText(locale, 'XML 格式不完整', 'XML is not well-formed')) : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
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
          <WsPanel
            title={title}
            meta={lines(out) + ' ' + c.lines}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="xml" readOnly wrap className="ws-code-editor" ariaLabel={title} />
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '校验', 'Validation')}>
          <div className="tk-result-tile">
            <span>XML</span>
            <strong>{tool.text.trim() ? (check.ok ? uiText(locale, '格式正确', 'Well-formed') : uiText(locale, '格式错误', 'Not well-formed')) : c.running}</strong>
          </div>
          {check.error ? <p className="ws-aside-hint" style={{ marginTop: 10, wordBreak: 'break-word' }}>{check.error}</p> : null}
        </WsSection>
        <WsSection title={uiText(locale, '结构', 'Structure')}>
          <ResultRow label={uiText(locale, '根元素', 'Root element')} value={check.root || '—'} />
          <ResultRow label={uiText(locale, '元素数量', 'Elements')} value={String(check.elements)} />
        </WsSection>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{c.input} · {c.lines}</span><strong>{lines(tool.text)}</strong></div>
            <div className="wc-stat"><span>{c.result} · {c.lines}</span><strong>{lines(out)}</strong></div>
            <div className="wc-stat"><span>{c.input} · {c.chars}</span><strong>{tool.text.length}</strong></div>
            <div className="wc-stat"><span>{c.result} · {c.chars}</span><strong>{out.length}</strong></div>
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}