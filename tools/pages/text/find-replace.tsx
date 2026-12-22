'use client';

import { useState } from 'react';
import { copyText, downloadBlob } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Find & Replace: dual panes with find/replace fields and a live match count in the rail (T2). */
export default function FindReplacePage({ locale }: PageProps) {
  const tool = useTool('find-replace');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('find-replace')!, locale);
  const find = String(tool.opts.find ?? '');
  const replace = String(tool.opts.replace ?? '');
  // An empty search leaves the text untouched; the engine's split('') would interleave the replacement.
  const out = find ? (tool.result?.text ?? '') : tool.text;
  const matches = find ? tool.text.split(find).length - 1 : 0;
  const diff = out.length - tool.text.length;
  const copyOut = async () => {
    if (!out) return;
    if (await copyText(out)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportOut = () => {
    if (out) downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'find-replace.txt');
  };
  const status = !tool.text.trim()
    ? c.inputPlaceholder
    : !find
      ? uiText(locale, '输入要查找的内容', 'Type something to find')
      : `${matches} ${uiText(locale, '处匹配', 'matches')}`;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyOut()} disabled={!out}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportOut} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out && find ? 'ok' : undefined}>
        {tool.error ? tool.error : status}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={`${out ? out.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copyOut()}>
                <Icon name={copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="find" />
            <FieldControl tool={tool} locale={locale} name="replace" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '匹配', 'Matches')}</span><strong>{matches}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '长度变化', 'Length change')}</span><strong>{diff > 0 ? `+${diff}` : diff}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void copyOut()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!tool.text && !find && !replace} onClick={tool.clear}>
            <Icon name="close" size={14} />{c.reset}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.emptyResultBody}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
