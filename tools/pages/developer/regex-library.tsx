'use client';

import { useEffect, useState } from "react";
import { wsCopy } from "@/lib/ws-copy";
import { uiText } from "@/lib/custom-i18n";
import { copyText } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Card, Center, CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

interface PatternItem { name: string; pattern: string }

function readPatterns(text: string): PatternItem[] {
  const items: PatternItem[] = [];
  for (const line of text.split("\n")) {
    const at = line.indexOf(": ");
    if (at > 0) items.push({ name: line.slice(0, at), pattern: line.slice(at + 2) });
  }
  return items;
}

/** Regex Patterns: load the built-in pattern library, then filter and copy single patterns (T5). */
export default function RegexLibraryPage({ locale }: PageProps) {
  const tool = useTool("regex-library", { auto: false });
  const c = wsCopy(locale);
  const [filter, setFilter] = useState("");
  const [copiedName, setCopiedName] = useState("");
  useEffect(() => {
    if (tool.spec) void tool.run();
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const items = readPatterns(out);
  const query = filter.trim().toLowerCase();
  const visible = query ? items.filter((item) => (item.name + " " + item.pattern).toLowerCase().includes(query)) : items;
  const copyOne = async (item: PatternItem) => {
    const ok = await copyText(item.pattern);
    if (!ok) return;
    setCopiedName(item.name);
    window.setTimeout(() => setCopiedName((prev) => (prev === item.name ? "" : prev)), 1200);
  };
  const label = uiText(locale, "正则库", "Pattern library");
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${visible.length}/${items.length} · ${label}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={label}
          meta={out ? `${visible.length}/${items.length}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? "check" : "copy"} size={15} />
            </button>
          ) : undefined}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderBottom: "1px solid var(--edge)" }}>
            <Icon name="search" size={15} />
            <input
              className="ws-input"
              type="search"
              value={filter}
              placeholder={uiText(locale, "筛选正则…", "Filter patterns…")}
              aria-label={uiText(locale, "筛选正则…", "Filter patterns…")}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          {visible.length ? (
            <div>
              {visible.map((item) => (
                <div className="tk-result-row" key={item.name} style={{ alignItems: "center" }}>
                  <span style={{ flex: "0 0 92px" }}>{item.name}</span>
                  <strong className="mono" style={{ flex: 1, minWidth: 0, textAlign: "start", fontWeight: 600 }}>{item.pattern}</strong>
                  <CopyIconButton onClick={() => void copyOne(item)} label={c.copy} done={copiedName === item.name} />
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{out ? uiText(locale, "没有匹配", "No matches") : tool.error ? tool.error : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
