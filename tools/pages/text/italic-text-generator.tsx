'use client';

import { useState } from 'react';
import { copyText, downloadBlob } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const PRESETS = ['Italic text', 'Hello world', 'Nice to meet you'];
const UPPER = [...'𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍'];
const LOWER = [...'𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧'];

function toItalic(text: string): string {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return UPPER[code - 65];
    if (code >= 97 && code <= 122) return LOWER[code - 97];
    return ch;
  }).join('');
}

/** Italic Text Generator: dual-pane Unicode italic converter with correct upper/lower glyphs and presets (T4). */
export default function ItalicTextGeneratorPage({ locale }: PageProps) {
  const tool = useTool('italic-text-generator');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('italic-text-generator')!, locale);
  const out = toItalic(tool.text);
  const copyOut = async () => {
    if (!out) return;
    if (await copyText(out)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportOut = () => {
    if (out) downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'italic-text-generator.txt');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyOut()} disabled={!out}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportOut} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={out ? 'ok' : undefined}>
        {out ? `${[...out].length} ${c.chars} · ${lines(out)} ${c.lines}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="ws-panel-meta">{c.sample}</span>
            <div className="ws-seg t4-seg">
              {PRESETS.map((preset) => (
                <button key={preset} type="button" className="ws-seg-btn" data-on={tool.text === preset} onClick={() => tool.setText(preset)}>
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={`${lines(tool.text)} ${c.lines}`}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={title}
              meta={`${lines(out)} ${c.lines}`}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copyOut()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
