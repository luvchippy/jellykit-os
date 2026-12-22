'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** SQL IN Clause Generator: one value per line in, a quoted IN (...) list out (T5). */
export default function SqlInClausePage({ locale }: PageProps) {
  const tool = useTool("sql-in-clause");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const values = tool.text.split(/[\n,]+/).map((value) => value.trim()).filter(Boolean);
  const numbers = values.filter((value) => /^-?\d+$/.test(value)).length;
  const strings = values.length - numbers;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${values.length} ${uiText(locale, "项", "Items")} · ${strings} ${uiText(locale, "字符串", "Strings")}` : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          meta={`${values.length} ${uiText(locale, "项", "Items")}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea className="t5-input" aria-label={c.input} placeholder={"1\n2\n3"} value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} />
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
                  <div className="tk-result-tile"><span>{uiText(locale, "项", "Items")}</span><strong>{values.length}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Numbers")}</span><strong>{numbers}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "字符串", "Strings")}</span><strong>{strings}</strong></div>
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
