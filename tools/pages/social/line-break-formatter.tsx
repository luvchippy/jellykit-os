'use client';

import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Line Break Formatter: wrap text at a chosen width, with the width control in the T4 toolbar. */
export default function LineBreakFormatterPage({ locale }: PageProps) {
  const tool = useTool('line-break-formatter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('line-break-formatter')!, locale);
  const out = tool.result?.text ?? '';
  const width = Number(tool.opts.width ?? 20);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${lineCount(tool.text)} → ${lineCount(out)} ${c.lines} · ${width} ${uiText(locale, '字符/行', 'chars/line')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div style={{ width: 190 }}>
              <FieldControl tool={tool} locale={locale} name="width" />
            </div>
            <span className="ws-aside-hint">{uiText(locale, '按指定宽度自动断行，控制帖子在手机上的每行长度。', 'Wrap text at the chosen width to control how many characters fit per line on mobile.')}</span>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={c.input}
              meta={`${lineCount(tool.text)} ${c.lines}`}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label={c.input}
                placeholder={uiText(locale, '粘贴一段连续的文字…', 'Paste a paragraph of continuous text…')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="soft"
              />
            </WsPanel>
            <WsPanel
              title={title}
              meta={`${lineCount(out)} ${c.lines}`}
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