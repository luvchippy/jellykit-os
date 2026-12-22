'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const countLines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Text <-> ASCII codes: instant dual-pane converter with an encode/decode switch (T4). */
export default function AsciiConverterPage({ locale }: PageProps) {
  const tool = useTool('ascii-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('ascii-converter')!, locale);
  const mode = String(tool.opts.mode ?? 'encode');
  const encode = mode !== 'decode';
  const out = tool.result?.text ?? '';
  const inTitle = encode ? specText(locale, 'Text') : 'ASCII';
  const outTitle = encode ? 'ASCII' : specText(locale, 'Text');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? tool.text.length + ' ' + c.chars + ' -> ' + out.length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg" role="group" aria-label={specText(locale, 'Mode')}>
              <button type="button" className="ws-seg-btn" data-on={mode === 'encode'} onClick={() => tool.setOpt('mode', 'encode')}>{specText(locale, 'Text to codes')}</button>
              <button type="button" className="ws-seg-btn" data-on={mode === 'decode'} onClick={() => tool.setOpt('mode', 'decode')}>{specText(locale, 'Codes to text')}</button>
            </div>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={inTitle}
              meta={countLines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label={inTitle}
                placeholder={encode ? c.inputPlaceholder : uiText(locale, '输入十进制 ASCII 码，空格或逗号分隔', 'Enter decimal ASCII codes separated by spaces or commas')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={outTitle}
              meta={countLines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}><Icon name={tool.copied ? 'check' : 'copy'} size={15} /></button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={outTitle} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
