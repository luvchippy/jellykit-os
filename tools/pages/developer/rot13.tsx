'use client';

import { wsCopy } from "@/lib/ws-copy";
import { Icon } from "@/components/icons";
import { WsPanel } from "@/components/Workspace";
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** ROT13: instant dual-pane letter rotation (T4). */
export default function Rot13Page({ locale }: PageProps) {
  const tool = useTool("rot13");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : tool.text ? `${tool.text.length} ${c.chars} → ${out.length} ${c.chars}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <code className="tk-note mono">A–M ↔ N–Z · a–m ↔ n–z</code>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={c.input}
              meta={`${tool.text.length} ${c.chars}`}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={c.result}
              meta={`${out.length} ${c.chars}`}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? "check" : "copy"} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={c.result} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
