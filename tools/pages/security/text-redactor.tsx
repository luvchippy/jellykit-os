'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Text Redactor: T4 dual pane with live counts of what the engine redacts. */
export default function TextRedactorPage({ locale }: PageProps) {
  const tool = useTool('text-redactor');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const emails = (tool.text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []).length;
  const phones = (tool.text.match(/\+?\d[\d\s().-]{6,}\d/g) ?? []).length;
  const ssns = (tool.text.match(/\b\d{3}-\d{2}-\d{4}\b/g) ?? []).length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={out ? 'ok' : undefined}>
        {out ? `${emails} ${specText(locale, 'Emails')} · ${phones} ${specText(locale, 'Phone numbers')} · ${ssns} SSN · ${uiText(locale, '已脱敏', 'redacted')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="ws-panel-meta">${emails} ${specText(locale, 'Emails')}</span>
            <span className="ws-panel-meta">${phones} ${specText(locale, 'Phone numbers')}</span>
            <span className="ws-panel-meta">${ssns} SSN</span>
            <span className="ws-panel-meta">{uiText(locale, '替换为 [email] / [phone] / [ssn]', 'Replaced with [email] / [phone] / [ssn]')}</span>
            {tool.text ? (
              <button className="ws-icon-btn t4-use" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : null}
          </div>
          <div className="t4-grid">
            <WsPanel title={specText(locale, 'Text')} meta={`${lineCount(tool.text)} ${c.lines}`}>
              <textarea
                className="t4-textarea"
                aria-label={specText(locale, 'Text')}
                placeholder={c.inputPlaceholder}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={c.result}
              meta={`${lineCount(out)} ${c.lines}`}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={c.result} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
