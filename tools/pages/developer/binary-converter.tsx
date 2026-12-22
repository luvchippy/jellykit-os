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

/** Text <-> 8-bit binary: instant dual-pane converter with a mode switch (T4). */
export default function BinaryConverterPage({ locale }: PageProps) {
  const tool = useTool('binary-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('binary-converter')!, locale);
  const mode = String(tool.opts.mode ?? 'encode');
  const encode = mode !== 'decode';
  const out = tool.result?.text ?? '';
  const inTitle = encode ? specText(locale, 'Text') : uiText(locale, '二进制', 'Binary');
  const outTitle = encode ? uiText(locale, '二进制', 'Binary') : specText(locale, 'Text');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? tool.text.length + ' ' + c.chars + ' -> ' + out.split(/\s+/).filter(Boolean).length + ' bytes' : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg" role="group" aria-label={specText(locale, 'Mode')}>
              <button type="button" className="ws-seg-btn" data-on={mode === 'encode'} onClick={() => tool.setOpt('mode', 'encode')}>{specText(locale, 'Text to binary')}</button>
              <button type="button" className="ws-seg-btn" data-on={mode === 'decode'} onClick={() => tool.setOpt('mode', 'decode')}>{specText(locale, 'Binary to text')}</button>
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
                placeholder={encode ? c.inputPlaceholder : uiText(locale, '输入 8 位二进制，空格分隔', 'Enter 8-bit binary values separated by spaces')}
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
              <textarea className="t4-textarea" readOnly aria-label={outTitle} value={out} placeholder={tool.error ? tool.error : c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
