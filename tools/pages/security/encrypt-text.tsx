'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Encrypt Text: T4 dual pane with passphrase and a locked AES-256-GCM algorithm field. */
export default function EncryptTextPage({ locale }: PageProps) {
  const tool = useTool('encrypt-text');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const failed = tool.result?.tone === 'error' || Boolean(tool.error);
  const ok = out.startsWith('JK1:');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={failed ? 'error' : ok ? 'ok' : undefined}>
        {tool.error ? tool.error : ok ? `JK1 · ${out.length} ${c.chars} · ${uiText(locale, 'AES-256-GCM 加密完成', 'Encrypted with AES-256-GCM')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div style={{ flex: '0 1 260px', minWidth: 190 }}>
              <FieldControl tool={tool} locale={locale} name="password" />
            </div>
            <label className="ws-field" style={{ flex: '0 0 190px' }}>
              <span className="ws-field-label">{specText(locale, 'Algorithm')}</span>
              <select className="ws-select" defaultValue="AES-256-GCM">
                <option value="AES-256-GCM">AES-256-GCM</option>
              </select>
            </label>
            <span className="ws-panel-meta">PBKDF2-SHA-256 · 150,000</span>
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
              meta={`${out.length} ${c.chars}`}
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
