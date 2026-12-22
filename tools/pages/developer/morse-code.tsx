'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { WsPanel } from "@/components/Workspace";
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** Morse Code Translator: instant dual-pane conversion with an encode/decode switch (T4). */
export default function MorseCodePage({ locale }: PageProps) {
  const tool = useTool("morse-code");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const mode = String(tool.opts.mode ?? "encode");
  const out = tool.result?.text ?? "";
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : tool.text ? `${tool.text.length} ${c.chars} → ${out.length} ${c.chars}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg" role="radiogroup" aria-label={specText(locale, "Mode")}>
              {(tool.field("mode")?.options ?? []).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={mode === option.value}
                  className="ws-seg-btn"
                  data-on={mode === option.value}
                  onClick={() => tool.setOpt("mode", option.value)}
                >
                  {specText(locale, option.label)}
                </button>
              ))}
            </div>
            <span className="tk-note">{uiText(locale, "字母用空格分隔，单词用 / 分隔", "Letters are separated by spaces, words by /")}</span>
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
              <textarea
                className="t4-textarea"
                aria-label={c.input}
                placeholder={mode === "decode" ? "... --- ..." : c.inputPlaceholder}
                value={tool.text}
                onChange={(event) => tool.setText(event.target.value)}
                spellCheck={false}
                wrap="off"
              />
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
