'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const utf8 = (value: string) => new TextEncoder().encode(value).length;

/** SVG Optimizer: instant stripped output in a dual-pane editor with byte savings (T4). */
export default function SvgOptimizerPage({ locale }: PageProps) {
  const tool = useTool('svg-optimizer');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;

  const title = toolTitle(TOOL_MAP.get('svg-optimizer')!, locale);
  const out = tool.result?.text ?? '';
  const inBytes = utf8(tool.text);
  const outBytes = utf8(out);
  const saved = out && inBytes > 0 ? Math.max(0, Math.round((1 - outBytes / inBytes) * 100)) : 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? formatBytes(inBytes) + ' → ' + formatBytes(outBytes) + ' · −' + saved + '%' : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title="SVG"
              meta={formatBytes(inBytes) + ' · ' + lines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label="SVG"
                placeholder="<svg viewBox='0 0 100 100'>…</svg>"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={uiText(locale, '优化结果', 'Optimized')}
              meta={out ? formatBytes(outBytes) + ' · −' + saved + '%' : undefined}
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
