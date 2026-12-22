'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WsPanel } from '@/components/Workspace';
import { PageProps, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodeBase32(input: string): { text: string; error: string } {
  const clean = input.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  if (!clean) return { text: '', error: '' };
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 1) {
    const index = ALPHABET.indexOf(clean[i]);
    if (index < 0) return { text: '', error: 'invalid' };
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)), error: '' };
  } catch {
    return { text: '', error: 'utf8' };
  }
}

const countLines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Base32 encode / decode: instant dual-pane converter with a mode switch (T4). */
export default function Base32EncoderPage({ locale }: PageProps) {
  const tool = useTool('base32-encoder');
  const c = wsCopy(locale);
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [copied, setCopied] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('base32-encoder')!, locale);
  const encodeOut = tool.result?.text ?? '';
  const decoded = mode === 'decode' ? decodeBase32(tool.text) : null;
  const out = mode === 'encode' ? encodeOut : decoded?.text ?? '';
  const outError = decoded?.error === 'invalid'
    ? uiText(locale, '输入包含非 Base32 字符', 'Input contains characters outside the Base32 alphabet')
    : decoded?.error === 'utf8'
      ? uiText(locale, '解码结果不是有效的 UTF-8 文本', 'Decoded bytes are not valid UTF-8 text')
      : '';
  const inTitle = mode === 'encode' ? specText(locale, 'Text') : 'Base32';
  const outTitle = mode === 'encode' ? 'Base32' : specText(locale, 'Text');
  const copy = async () => {
    if (!out) return;
    const ok = await copyText(out);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const download = () => {
    if (out) downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'base32.txt');
  };
  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" disabled={!out} onClick={() => void copy()}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <ToolStatus tone={tool.error || outError ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : outError ? outError : out ? tool.text.length + ' ' + c.chars + ' -> ' + out.length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <div className="ws-seg t4-seg" role="group" aria-label={title}>
              <button type="button" className="ws-seg-btn" data-on={mode === 'encode'} onClick={() => setMode('encode')}>{specText(locale, 'Encode')}</button>
              <button type="button" className="ws-seg-btn" data-on={mode === 'decode'} onClick={() => setMode('decode')}>{specText(locale, 'Decode')}</button>
            </div>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={inTitle}
              meta={countLines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label={inTitle}
                placeholder={mode === 'encode' ? c.inputPlaceholder : uiText(locale, '输入 Base32 字符串', 'Enter a Base32 string')}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={outTitle}
              meta={countLines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}><Icon name={copied ? 'check' : 'copy'} size={15} /></button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={outTitle} value={out} placeholder={outError || c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
