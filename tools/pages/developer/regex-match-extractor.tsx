'use client';

import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { Icon } from "@/components/icons";
import { WsAside, WsPanel, WsSection } from "@/components/Workspace";
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** Regex Match Extractor: source text on the left, every match listed on the right; pattern in the rail (T2). */
export default function RegexMatchExtractorPage({ locale }: PageProps) {
  const tool = useTool("regex-match-extractor");
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const matches = out ? out.split("\n") : [];
  const label = uiText(locale, "匹配结果", "Matches");
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : tool.text ? `${matches.length} ${label}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(event) => tool.setText(event.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={label}
            meta={tool.text ? `${matches.length}` : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? "check" : "copy"} size={15} />
              </button>
            ) : undefined}
          >
            {tool.error ? (
              <div className="tk-empty-hint">{tool.error}</div>
            ) : matches.length ? (
              <div className="json-table-wrap" style={{ padding: 0 }}>
                {matches.map((match, index) => (
                  <div className="tk-result-row" key={index}>
                    <span>{index + 1}</span>
                    <strong className="mono" style={{ flex: 1, minWidth: 0, textAlign: "start" }}>{match}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="tk-empty-hint">{tool.text ? uiText(locale, "没有匹配", "No matches") : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, "Pattern")}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="pattern" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{label}</span><strong>{matches.length}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{tool.text ? tool.text.split(/\r?\n/).length : 0}</strong></div>
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
