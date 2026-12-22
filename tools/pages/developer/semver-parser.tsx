'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

function readParts(text: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const at = line.indexOf(": ");
    if (at > 0) parts[line.slice(0, at)] = line.slice(at + 2);
  }
  return parts;
}

/** SemVer Parser: break a version string into major / minor / patch / prerelease / build tiles (T5). */
export default function SemverParserPage({ locale }: PageProps) {
  const tool = useTool("semver-parser");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const parts = readParts(out);
  const valid = "major" in parts;
  const fields: [string, string][] = valid ? [
    [specText(locale, "Major"), parts.major],
    [specText(locale, "Minor"), parts.minor],
    [specText(locale, "Patch"), parts.patch],
    [uiText(locale, "预发布", "Prerelease"), parts.prerelease ?? "—"],
    [uiText(locale, "构建", "Build"), parts.build ?? "—"],
  ] : [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (out && !valid) ? "error" : valid ? "ok" : undefined}>
        {tool.error ? tool.error : out ? (valid ? `${tool.text.trim()} → ${parts.major}.${parts.minor}.${parts.patch}` : out) : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, "版本号", "Version")}>
          <div style={{ padding: 16 }}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, "版本号", "Version")}</span>
              <input className="ws-input mono" type="text" value={tool.text} placeholder="1.4.2-beta.1+build.7" onChange={(event) => tool.setText(event.target.value)} spellCheck={false} />
            </label>
          </div>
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
            <div style={{ padding: 16 }}>
              <div className="tk-result-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                {fields.map(([fieldLabel, value]) => (
                  <div className="tk-result-tile" key={fieldLabel}>
                    <span>{fieldLabel}</span>
                    <strong className="mono" style={{ fontSize: 16 }}>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
