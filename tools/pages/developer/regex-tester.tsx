'use client';

import { useState } from "react";
import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { WsAside, WsPanel, WsSection } from "@/components/Workspace";
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

interface MatchItem { index: number; match: string; groups: string[] }

function readMatches(text: string): MatchItem[] {
  if (!text || text === "No matches") return [];
  const items: MatchItem[] = [];
  for (const line of text.split("\n")) {
    const head = line.match(/^(\d+)\.\s([\s\S]*)$/);
    if (!head) continue;
    let body = head[2];
    let groups: string[] = [];
    const marker = body.indexOf("  groups: ");
    if (marker >= 0) {
      groups = body.slice(marker + 10).split(", ");
      body = body.slice(0, marker);
    }
    items.push({ index: Number(head[1]), match: body, groups });
  }
  return items;
}

/** Regex Tester: test string, live matches with capture groups, and a replacement preview (T2). */
export default function RegexTesterPage({ locale }: PageProps) {
  const tool = useTool("regex-tester");
  const c = wsCopy(locale);
  const [replacement, setReplacement] = useState("");
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const matches = readMatches(out);
  const noMatch = out === "No matches";
  const pattern = String(tool.opts.pattern ?? "");
  const flags = String(tool.opts.flags ?? "g");
  let replaced = "";
  if (!tool.error && tool.text && replacement !== "") {
    try { replaced = tool.text.replace(new RegExp(pattern, flags), replacement); } catch { replaced = ""; }
  }
  const showReplace = replacement !== "" && !tool.error;
  const label = uiText(locale, "匹配结果", "Matches");
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out && !noMatch ? "ok" : undefined}>
        {tool.error ? tool.error : tool.text ? (noMatch ? uiText(locale, "没有匹配", "No matches") : `${matches.length} ${label}`) : c.inputPlaceholder}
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
            <textarea className="ws-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={label}
            meta={out ? `${matches.length}` : undefined}
            tools={out && !noMatch ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? "check" : "copy"} size={15} />
              </button>
            ) : undefined}
          >
            {tool.error ? (
              <div className="tk-empty-hint">{tool.error}</div>
            ) : !tool.text ? (
              <div className="tk-empty-hint">{c.emptyResultTitle}</div>
            ) : (
              <div className="json-table-wrap" style={{ padding: 0 }}>
                {matches.length ? matches.map((item) => (
                  <div className="tk-result-row" key={item.index} style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                      <span>#{item.index}</span>
                      <strong className="mono" style={{ flex: 1, minWidth: 0, textAlign: "start" }}>{item.match}</strong>
                    </div>
                    {item.groups.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, paddingLeft: 26 }}>
                        <span className="tk-note">{uiText(locale, "捕获组", "Groups")}</span>
                        {item.groups.map((group, gi) => (
                          <code key={gi} className="mono" style={{ padding: "1px 6px", border: "1px solid var(--edge)", borderRadius: 6 }}>{group === "" ? "∅" : group}</code>
                        ))}
                      </div>
                    )}
                  </div>
                )) : (
                  <div className="tk-empty-hint">{noMatch ? uiText(locale, "没有匹配", "No matches") : c.emptyResultTitle}</div>
                )}
                {showReplace && (
                  <div style={{ borderTop: "1px solid var(--edge)", padding: "12px 14px" }}>
                    <div className="label" style={{ marginBottom: 8 }}>{uiText(locale, "替换预览", "Replace preview")}</div>
                    <pre className="tk-pre" style={{ padding: 0 }}>{replaced}</pre>
                  </div>
                )}
              </div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, "Pattern")}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="pattern" />
            <FieldControl tool={tool} locale={locale} name="flags" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, "替换为", "Replacement")}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, "替换为", "Replacement")}</span>
            <input className="ws-input mono" type="text" value={replacement} placeholder="$1" onChange={(event) => setReplacement(event.target.value)} spellCheck={false} />
          </label>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{label}</span><strong>{matches.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, "捕获组", "Groups")}</span><strong>{matches.reduce((sum, item) => sum + item.groups.length, 0)}</strong></div>
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
