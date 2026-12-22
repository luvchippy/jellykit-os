'use client';

import { useEffect } from "react";
import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

interface MockRecord { uuid?: string; name?: string; email?: string; createdAt?: string; [key: string]: unknown }

function readRows(text: string): MockRecord[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? (value as MockRecord[]) : [];
  } catch {
    return [];
  }
}

/** Mock Data Generator: pick a record count, generate and preview the table (T5). */
export default function MockDataGeneratorPage({ locale }: PageProps) {
  const tool = useTool("mock-data-generator", { auto: false });
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec) void tool.run();
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const rows = readRows(out);
  const columns = rows.length ? Object.keys(rows[0]) : [];
  const bytes = out ? new TextEncoder().encode(out).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${rows.length} ${specText(locale, "Records")} · ${columns.length} ${uiText(locale, "字段", "Fields")} · ${bytes} ${specText(locale, "Bytes")}` : c.emptyResultTitle}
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
          meta={out ? `${rows.length} ${specText(locale, "Records")}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? "check" : "copy"} size={15} />
            </button>
          ) : undefined}
        >
          {out ? (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid">
                  <div className="tk-result-tile"><span>{specText(locale, "Records")}</span><strong>{rows.length}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "字段", "Fields")}</span><strong>{columns.length}</strong></div>
                </div>
              </div>
              {columns.length > 0 && (
                <div className="json-table-wrap" style={{ maxHeight: 320, borderTop: "1px solid var(--edge)" }}>
                  <table className="json-table">
                    <thead><tr>{columns.map((col) => <th key={col}>{col}</th>)}</tr></thead>
                    <tbody>
                      {rows.map((row, i) => (
                        <tr key={i}>{columns.map((col) => <td key={col}>{row[col] === null || row[col] === undefined ? "" : String(row[col])}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <details style={{ borderTop: "1px solid var(--edge)" }}>
                <summary style={{ cursor: "pointer", padding: "10px 16px", fontSize: 12.5, fontWeight: 700, color: "var(--ink-2)" }}>{uiText(locale, "原始 JSON", "Raw JSON")}</summary>
                <div className="tk-card-body--flush"><pre className="tk-pre">{out}</pre></div>
              </details>
            </>
          ) : (
            <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
