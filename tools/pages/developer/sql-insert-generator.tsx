'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** SQL INSERT Generator: CSV rows + table name in, batched INSERT statements out (T5). */
export default function SqlInsertGeneratorPage({ locale }: PageProps) {
  const tool = useTool("sql-insert-generator");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const lines = tool.text.trim() ? tool.text.trim().split("\n") : [];
  const header = lines[0] ? lines[0].split(",").map((cell) => cell.trim()).filter(Boolean) : [];
  const dataRows = Math.max(0, lines.length - 1);
  const statements = out ? out.split("\n").filter(Boolean).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${dataRows} ${specText(locale, "Rows")} · ${header.length} ${specText(locale, "Columns")}` : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="table" />
            <label className="ws-field" style={{ gridColumn: "1 / -1" }}>
              <span className="ws-field-label">{uiText(locale, "CSV 数据", "CSV data")}<b>{dataRows} × {header.length}</b></span>
              <textarea
                className="ws-input ws-input-area"
                rows={7}
                aria-label={uiText(locale, "CSV 数据", "CSV data")}
                placeholder={"name,role\nAda,engineer\nGrace,admiral"}
                value={tool.text}
                onChange={(event) => tool.setText(event.target.value)}
                spellCheck={false}
              />
            </label>
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={out ? `${statements} INSERT` : undefined}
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
                  <div className="tk-result-tile"><span>{specText(locale, "Rows")}</span><strong>{dataRows}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Columns")}</span><strong>{header.length}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "语句数", "Statements")}</span><strong>{statements}</strong></div>
                </div>
              </div>
              <div className="tk-card-body--flush" style={{ borderTop: "1px solid var(--edge)" }}>
                <pre className="tk-pre">{out}</pre>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
