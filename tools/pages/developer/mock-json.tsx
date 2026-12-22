'use client';

import { useEffect } from "react";
import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

interface MockRow { id?: number; name?: string; email?: string; active?: boolean; score?: number }

function readRows(text: string): MockRow[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? (value as MockRow[]) : [];
  } catch {
    return [];
  }
}

/** Mock JSON Generator: pick a row count, then read the records as metrics and raw JSON (T5). */
export default function MockJsonPage({ locale }: PageProps) {
  const tool = useTool("mock-json", { auto: false });
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec) void tool.run();
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const rows = readRows(out);
  const active = rows.filter((row) => row.active === true).length;
  const scores = rows.map((row) => row.score).filter((score): score is number => typeof score === "number");
  const average = scores.length ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10 : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${rows.length} ${specText(locale, "Rows")} · ${active} ${uiText(locale, "启用", "Active")}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, "生成设置", "Generator settings")}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="count" />
          </FieldGrid>
          <div style={{ padding: "0 16px 16px" }}>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={tool.busy} onClick={() => void tool.run()}>
              <Icon name="sparkles" size={14} />{tool.busy ? c.running : uiText(locale, "生成", "Generate")}
            </button>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={out ? `${[...out].length} ${c.chars}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? "check" : "copy"} size={15} />
            </button>
          ) : undefined}
        >
          {out ? (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                  <div className="tk-result-tile"><span>{specText(locale, "Rows")}</span><strong>{rows.length}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "启用", "Active")}</span><strong>{active}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "平均分", "Average score")}</span><strong>{average}</strong></div>
                </div>
              </div>
              <div className="tk-card-body--flush" style={{ borderTop: "1px solid var(--edge)" }}>
                <ResultPre>{out}</ResultPre>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
