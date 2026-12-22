'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Diff Checker: two texts side by side, line-by-line diff with coloured removals and additions (T3). */
export default function DiffCheckerPage({ locale }: PageProps) {
  const tool = useTool('diff-checker');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rightText = String(tool.opts.other ?? '');
  const diffLines = out ? out.split('\n') : [];
  const changed = diffLines.filter((line) => line.startsWith('~ ')).length;
  const same = diffLines.length - changed;
  const inLines = tool.text ? tool.text.split(/\r?\n/).length : 0;
  const rightLines = rightText ? rightText.split(/\r?\n/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${changed} ${uiText(locale, '处差异', 'changes')} · ${same} ${uiText(locale, '相同', 'unchanged')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={`${inLines} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea
              className="ws-textarea"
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
            meta={`${changed} ${uiText(locale, '差异', 'Changes')}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: '12.5px', lineHeight: 1.65 }}>
                {diffLines.map((line, i) => {
                  if (!line.startsWith('~ ')) {
                    return (
                      <div key={i} style={{ display: 'flex', gap: 10, color: 'var(--ink-2)', whiteSpace: 'pre-wrap' }}>
                        <span style={{ flex: 'none', width: 26, textAlign: 'right', color: 'var(--ink-4)', userSelect: 'none' }}>{i + 1}</span>
                        <span>{line.slice(2) || ' '}</span>
                      </div>
                    );
                  }
                  const body = line.slice(2);
                  const sep = body.indexOf('  →  ');
                  const left = sep >= 0 ? body.slice(0, sep) : body;
                  const right = sep >= 0 ? body.slice(sep + 5) : '';
                  return (
                    <div key={i} style={{ display: 'flex', gap: 10, margin: '3px 0', padding: '3px 0', borderTop: '1px solid var(--edge)', borderBottom: '1px solid var(--edge)' }}>
                      <span style={{ flex: 'none', width: 26, textAlign: 'right', color: 'var(--ink-4)', userSelect: 'none' }}>{i + 1}</span>
                      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ whiteSpace: 'pre-wrap', color: 'var(--danger)' }}>− {left || ' '}</span>
                        <span style={{ whiteSpace: 'pre-wrap', color: 'var(--success)' }}>+ {right || ' '}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Second text')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Second text')}</span>
            <textarea
              className="ws-input ws-input-area"
              rows={12}
              value={rightText}
              onChange={(e) => tool.setOpt('other', e.target.value)}
              spellCheck={false}
            />
          </label>
        </WsSection>
        <WsSection title={c.result}>
          <div className="ws-stat-grid">
            <div className="ws-stat"><span>{uiText(locale, '差异', 'Changes')}</span><strong>{changed}</strong></div>
            <div className="ws-stat"><span>{c.lines}</span><strong>{diffLines.length}</strong></div>
            <div className="ws-stat"><span>{c.input}</span><strong>{inLines}</strong></div>
            <div className="ws-stat"><span>{specText(locale, 'Second text')}</span><strong>{rightLines}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.localStatus}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
