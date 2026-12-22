'use client';

import { wsCopy } from "@/lib/ws-copy";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { WsPanel } from "@/components/Workspace";
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

function readParams(text: string): [string, string][] {
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    return Object.entries(value as Record<string, unknown>).map(([key, val]) => [key, String(val)]);
  } catch {
    return [];
  }
}

/** Query String Parser: URL or query text on the left, decoded parameters on the right (T2). */
export default function QueryStringParserPage({ locale }: PageProps) {
  const tool = useTool("query-string-parser");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const params = readParams(out);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${params.length} ${uiText(locale, "参数", "Parameters")}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={c.input} placeholder="https://example.com/?a=1&b=hello%20world" value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={c.result}
            meta={out ? `${params.length} ${uiText(locale, "参数", "Parameters")}` : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? "check" : "copy"} size={15} />
              </button>
            ) : undefined}
          >
            {tool.error ? (
              <div className="tk-empty-hint">{tool.error}</div>
            ) : out ? (
              params.length ? (
                <div className="json-table-wrap" style={{ padding: 0 }}>
                  {params.map(([key, value]) => (
                    <ResultRow key={key} label={key} value={value === "" ? "∅" : value} />
                  ))}
                </div>
              ) : (
                <div className="tk-empty-hint">{uiText(locale, "没有参数", "No parameters")}</div>
              )
            ) : (
              <div className="tk-empty-hint">{c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
    </>
  );
}
