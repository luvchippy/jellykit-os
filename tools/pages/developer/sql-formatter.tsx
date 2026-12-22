'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { CodeEditor } from "@/components/CodeEditor";
import { WsAside, WsPanel, WsSection } from "@/components/Workspace";
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** SQL Formatter: CodeMirror input / output panes with line and size statistics in the rail (T2). */
export default function SqlFormatterPage({ locale }: PageProps) {
  const tool = useTool("sql-formatter");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const inLines = tool.text ? tool.text.split(/\r?\n/).length : 0;
  const outLines = out ? out.split(/\r?\n/).length : 0;
  const bytes = out ? new TextEncoder().encode(out).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${inLines} → ${outLines} ${c.lines} · ${[...out].length} ${c.chars}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${inLines} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="sql" placeholder="SELECT id, name FROM users WHERE active = 1;" ariaLabel={c.input} className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={c.result}
            meta={`${outLines} ${c.lines}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? "check" : "copy"} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="sql" readOnly wrap ariaLabel={c.result} className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{c.input}</span><strong>{inLines}</strong><small>{c.lines}</small></div>
            <div className="wc-stat"><span>{c.result}</span><strong>{outLines}</strong><small>{c.lines}</small></div>
            <div className="wc-stat"><span>{c.chars}</span><strong>{[...out].length}</strong></div>
            <div className="wc-stat"><span>{specText(locale, "Bytes")}</span><strong>{bytes}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out || tool.busy} onClick={() => tool.setText(out)}>
            <Icon name="arrow-right" size={14} />{uiText(locale, "用结果替换输入", "Use result as input")}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? "check" : "copy"} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
