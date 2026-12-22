'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

function splitPairs(query: string): { key: string; value: string }[] {
  if (!query) return [];
  return query.split("&").map((part) => {
    const at = part.indexOf("=");
    return at < 0 ? { key: part, value: "" } : { key: part.slice(0, at), value: part.slice(at + 1) };
  });
}

function decodeSafe(value: string): string {
  try { return decodeURIComponent(value.replace(/\+/g, " ")); } catch { return value; }
}

/** Query String Builder: JSON object in, encoded query string and per-parameter rows out (T5). */
export default function QueryStringBuilderPage({ locale }: PageProps) {
  const tool = useTool("query-string-builder");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const ran = tool.result?.text !== undefined;
  const pairs = splitPairs(out);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : ran ? "ok" : undefined}>
        {tool.error ? tool.error : ran ? `${pairs.length} ${uiText(locale, "参数个数", "Pairs")} · ${out.length} ${c.chars}` : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea
            className="t5-input"
            aria-label={c.input}
            placeholder="JSON object"
            value={tool.text}
            onChange={(event) => tool.setText(event.target.value)}
            spellCheck={false}
          />
        </Card>
        <Card
          title={c.result}
          meta={ran ? `${pairs.length} ${uiText(locale, "参数个数", "Pairs")}` : undefined}
          tools={ran ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? "check" : "copy"} size={15} />
            </button>
          ) : undefined}
        >
          {tool.error ? (
            <div className="tk-empty-hint">{tool.error}</div>
          ) : ran ? (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid">
                  <div className="tk-result-tile"><span>{uiText(locale, "参数个数", "Pairs")}</span><strong>{pairs.length}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Length")}</span><strong>{out.length}</strong></div>
                </div>
              </div>
              <div className="tk-card-body--flush" style={{ borderTop: "1px solid var(--edge)", borderBottom: pairs.length ? "1px solid var(--edge)" : undefined }}>
                <pre className="tk-pre">?{out}</pre>
              </div>
              {pairs.length > 0 && (
                <div style={{ maxHeight: 260, overflow: "auto" }}>
                  {pairs.map((pair, index) => (
                    <ResultRow key={index} label={decodeSafe(pair.key)} value={pair.value} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
