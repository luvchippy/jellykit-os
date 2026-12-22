'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** snake_case: instant dual-pane identifier converter (T4). */
export default function SnakeCasePage({ locale }: PageProps) {
  const tool = useTool('snake-case');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('snake-case')!, locale);
  const out = tool.result?.text ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? out.length + ' ' + c.chars + ' · ' + out.split('_').length + ' ' + uiText(locale, '段', 'segments') : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={tool.text.trim() ? tool.text.trim().split(/\s+/).length + ' ' + c.words : '0 ' + c.words}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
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
              title={title}
              meta={out ? out.split('_').length + ' ' + uiText(locale, '段', 'segments') : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                readOnly
                aria-label={title}
                value={out}
                placeholder={tool.busy ? c.running : c.emptyResultTitle}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
