'use client';

import { wsCopy } from "@/lib/ws-copy";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { WsPanel } from "@/components/Workspace";
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

const SPECIAL = ". * + ? ^ $ { } ( ) | [ ] \\";

/** Regex Escape: literal text in, backslash-escaped pattern out (T4). */
export default function RegexEscapePage({ locale }: PageProps) {
  const tool = useTool("regex-escape");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const escapes = [...out].filter((ch) => ch === "\\").length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${escapes} ${uiText(locale, "个字符已转义", "characters escaped")}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="tk-note">{uiText(locale, "需要转义的字符", "Special characters")}</span>
            <code className="tk-note mono">{SPECIAL}</code>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={c.input}
              meta={`${tool.text.length} ${c.chars}`}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={c.result}
              meta={`${out.length} ${c.chars}`}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? "check" : "copy"} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={c.result} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
