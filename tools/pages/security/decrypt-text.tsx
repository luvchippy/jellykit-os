'use client';

import { useEffect, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Decrypt Text: T4 dual pane, passphrase field, surfaces wrong-passphrase errors clearly. */
export default function DecryptTextPage({ locale }: PageProps) {
  const tool = useTool('decrypt-text');
  const c = wsCopy(locale);
  const clearedSample = useRef(false);
  useEffect(() => {
    if (!tool.spec || clearedSample.current) return;
    clearedSample.current = true;
    if (tool.text === 'JK1:...') tool.clear();
  }, [tool.spec, tool.text, tool.clear]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const error = tool.error || (tool.result?.tone === 'error' ? tool.result.text ?? '' : '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `${out.length} ${c.chars} · ${uiText(locale, '解密完成', 'Decrypted')}` : c.emptyResultTitle}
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
                placeholder="JK1:..."
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={c.result}
              meta={out ? `${out.length} ${c.chars}` : undefined}
              tools={out && !error ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {error ? (
                <div className="ws-result-pad">
                  <div className="notice" data-tone="error">{error}</div>
                </div>
              ) : (
                <textarea className="t4-textarea" readOnly aria-label={c.result} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
              )}
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
