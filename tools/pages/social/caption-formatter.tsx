'use client';

import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const paragraphCount = (value: string) => (value ? value.split(/\n{2,}/).filter((part) => part.trim().length > 0).length : 0);

/** Caption Formatter: instant side-by-side tidy-up for Instagram captions (T4). */
export default function CaptionFormatterPage({ locale }: PageProps) {
  const tool = useTool('caption-formatter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('caption-formatter')!, locale);
  const out = tool.result?.text ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${paragraphCount(tool.text)} → ${paragraphCount(out)} ${uiText(locale, '段', 'paragraphs')} · ${[...out].length} ${c.chars}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="ws-aside-hint">{uiText(locale, '每个非空行会变成一段，段落之间留一个空行，更适合 Instagram 文案。', 'Each non-empty line becomes its own paragraph with a blank line between them — easier to read on Instagram.')}</span>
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
                placeholder={uiText(locale, '每行一句文案…', 'One line of your caption per row…')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={title}
              meta={`${paragraphCount(out)} ${uiText(locale, '段', 'paragraphs')}`}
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