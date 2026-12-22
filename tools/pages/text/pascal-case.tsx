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
const splitWords = (value: string) => value.match(/[A-Za-z0-9]+|[\u4e00-\u9fff]/g) ?? [];

/** PascalCase: dual-pane converter with the detected word chips above the panes (T4). */
export default function PascalCasePage({ locale }: PageProps) {
  const tool = useTool('pascal-case');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pascal-case')!, locale);
  const out = tool.result?.text ?? '';
  const words = splitWords(tool.text);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : words.length + ' ' + c.words + ' → ' + [...out].length + ' ' + c.chars}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="ws-panel-meta">{uiText(locale, '识别到的词', 'Words detected')}</span>
            {words.slice(0, 12).map((word, index) => (
              <span className="ws-chip" key={index + '-' + word}>{word}</span>
            ))}
            {words.length > 12 && <span className="ws-chip">+{words.length - 12}</span>}
          </div>
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={words.length + ' ' + c.words}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={title}
              meta={[...out].length + ' ' + c.chars}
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
