'use client';

import { useState } from 'react';
import { copyText, downloadBlob } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const CIRCLED_UPPER = [...'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ'];
const CIRCLED_LOWER = [...'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ'];
const CIRCLED_DIGITS = [...'⓪①②③④⑤⑥⑦⑧⑨'];
const SQUARED = [...'🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉'];

function toCircled(text: string): string {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return CIRCLED_UPPER[code - 65];
    if (code >= 97 && code <= 122) return CIRCLED_LOWER[code - 97];
    if (code >= 48 && code <= 57) return CIRCLED_DIGITS[code - 48];
    return ch;
  }).join('');
}

function toSquared(text: string): string {
  return [...text].map((ch) => {
    const code = ch.toUpperCase().charCodeAt(0);
    return code >= 65 && code <= 90 ? SQUARED[code - 65] : ch;
  }).join('');
}

/** Bubble Text: dual-pane circled and squared letter converter with a style toggle (T4). */
export default function BubbleTextPage({ locale }: PageProps) {
  const tool = useTool('bubble-text');
  const c = wsCopy(locale);
  const [mode, setMode] = useState<'circled' | 'squared'>('circled');
  const [copied, setCopied] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('bubble-text')!, locale);
  const onCircled = mode === 'circled';
  const out = onCircled ? toCircled(tool.text) : toSquared(tool.text);
  const modeLabel = onCircled ? uiText(locale, '圆圈', 'Circled') : uiText(locale, '方框', 'Squared');
  const copyOut = async () => {
    if (!out) return;
    if (await copyText(out)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportOut = () => {
    if (out) downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'bubble-text.txt');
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
        {out ? `${[...out].length} ${c.chars} · ${modeLabel}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg">
              <button type="button" className="ws-seg-btn" data-on={onCircled} onClick={() => setMode('circled')}>{uiText(locale, '圆圈', 'Circled')}</button>
              <button type="button" className="ws-seg-btn" data-on={!onCircled} onClick={() => setMode('squared')}>{uiText(locale, '方框', 'Squared')}</button>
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
