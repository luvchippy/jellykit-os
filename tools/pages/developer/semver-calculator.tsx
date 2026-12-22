'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** SemVer Calculator: current version + bump kind in, the next version as metric tiles out (T5). */
export default function SemverCalculatorPage({ locale }: PageProps) {
  const tool = useTool("semver-calculator");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const sep = out.indexOf(": ");
  const valid = out !== "" && sep > 0 && /^\d+\.\d+\.\d+$/.test(out.slice(sep + 2));
  const next = valid ? out.slice(sep + 2) : "";
  const nextParts = valid ? next.split(".") : [];
  const kind = String(tool.opts.kind ?? "patch");
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (out && !valid) ? "error" : valid ? "ok" : undefined}>
        {tool.error ? tool.error : out ? (valid ? `${tool.text.trim()} → ${next}` : out) : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, "版本号", "Version")}</span>
              <input className="ws-input mono" type="text" value={tool.text} placeholder="1.4.2" onChange={(event) => tool.setText(event.target.value)} spellCheck={false} />
            </label>
            <FieldControl tool={tool} locale={locale} name="kind" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? "check" : "copy"} size={15} />
            </button>
          ) : undefined}
        >
          {!out ? (
            <div className="tk-empty-hint">{c.emptyResultTitle}</div>
          ) : !valid ? (
            <div className="tk-empty-hint">{out}</div>
          ) : (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                  <div className="tk-result-tile" style={{ gridColumn: "1 / -1" }}>
                    <span>{uiText(locale, "升级后版本", "Next version")}</span>
                    <strong className="mono">{next}</strong>
                    <small>{kind}</small>
                  </div>
                  <div className="tk-result-tile"><span>{specText(locale, "Major")}</span><strong>{nextParts[0]}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Minor")}</span><strong>{nextParts[1]}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Patch")}</span><strong>{nextParts[2]}</strong></div>
                </div>
              </div>
              <p className="tk-note" style={{ padding: "0 16px 14px" }}>{uiText(locale, "升级会丢弃预发布与构建元数据。", "Bumping drops prerelease and build metadata.")}</p>
            </>
          )}
        </Card>
      </Center>
    </>
  );
}
