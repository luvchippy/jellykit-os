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

/** Unicode Escape Converter: dual-pane instant conversion with an Escape/Unescape switch (T4). */
export default function UnicodeConverterPage({ locale }: PageProps) {
  const tool = useTool('unicode-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('unicode-converter')!, locale);
  const mode = String(tool.opts.mode ?? 'encode');
  const out = tool.result?.text ?? '';
  const useOutput = () => {
    if (!out || tool.result?.tone === 'error') return;
    tool.setOpt('mode', mode === 'encode' ? 'decode' : 'encode');
    tool.setText(out);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? tool.result?.tone === 'error' ? 'error' : 'ok' : undefined}>
        {tool.error ? tool.error : out ? [...tool.text].length + ' → ' + [...out].length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg" role="radiogroup" aria-label={specText(locale, 'Mode')}>
              <button type="button" role="radio" aria-checked={mode === 'encode'} data-on={mode === 'encode'} className="ws-seg-btn" onClick={() => tool.setOpt('mode', 'encode')}>{specText(locale, 'Escape')}</button>
              <button type="button" role="radio" aria-checked={mode === 'decode'} data-on={mode === 'decode'} className="ws-seg-btn" onClick={() => tool.setOpt('mode', 'decode')}>{specText(locale, 'Unescape')}</button>
            </div>
            <button className="btn t4-use" type="button" disabled={!out} onClick={useOutput}>{uiText(locale, '把输出作为输入', 'Use output as input')}</button>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={lines(tool.text) + ' ' + c.lines}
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
              meta={lines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}