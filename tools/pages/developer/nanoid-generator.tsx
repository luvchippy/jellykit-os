'use client';

import { useEffect, useState } from "react";
import { wsCopy } from "@/lib/ws-copy";
import { specText } from "@/lib/spec-i18n";
import { uiText } from "@/lib/custom-i18n";
import { copyText } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from "@/components/toolkit";

/** Nano ID Generator: length/count form with per-ID copy rows and an entropy estimate (T5). */
export default function NanoidGeneratorPage({ locale }: PageProps) {
  const tool = useTool("nanoid-generator", { auto: false });
  const c = wsCopy(locale);
  const [copiedId, setCopiedId] = useState("");
  useEffect(() => {
    if (tool.spec) void tool.run();
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? "";
  const ids = out ? out.split("\n").filter(Boolean) : [];
  const size = Number(tool.opts.size ?? 21);
  const copyOne = async (id: string) => {
    const ok = await copyText(id);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? "" : prev)), 1200);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? "error" : out ? "ok" : undefined}>
        {tool.error ? tool.error : out ? `${ids.length} × ${size}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, "生成设置", "Generator settings")}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="size" />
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
          meta={out ? `${ids.length} × ${size}` : undefined}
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
                  <div className="tk-result-tile"><span>{uiText(locale, "数量", "Count")}</span><strong>{ids.length}</strong></div>
                  <div className="tk-result-tile"><span>{specText(locale, "Length")}</span><strong>{ids[0]?.length ?? size}</strong></div>
                  <div className="tk-result-tile"><span>{uiText(locale, "熵", "Entropy")}</span><strong>{(ids[0]?.length ?? size) * 6} bits</strong></div>
                </div>
              </div>
              <div style={{ borderTop: "1px solid var(--edge)" }}>
                {ids.map((id, index) => (
                  <div className="tk-result-row" key={id + "-" + index}>
                    <span>{index + 1}</span>
                    <strong className="mono" style={{ flex: 1, textAlign: "start" }}>{id}</strong>
                    <CopyIconButton onClick={() => void copyOne(id)} label={c.copy} done={copiedId === id} />
                  </div>
                ))}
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
