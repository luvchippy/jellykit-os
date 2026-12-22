'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { MIME } from '@/lib/ops/net';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const COMMON = ['json', 'png', 'pdf', 'mp4', 'wasm', 'md'];

/** MIME Type Lookup: extension to MIME, or MIME back to extensions (T5). */
export default function MimeLookupPage({ locale }: PageProps) {
  const tool = useTool('mime-lookup');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState(false);
  const raw = tool.text.trim().replace(/^\./, '').toLowerCase();
  const isMime = raw.includes('/');
  const matches = useMemo(() => (isMime && raw ? Object.entries(MIME).filter(([, value]) => value === raw).map(([ext]) => ext).sort() : []), [isMime, raw]);
  const known = !isMime && raw ? Boolean(MIME[raw]) : false;
  const engineText = tool.result?.text ?? '';
  const mime = isMime ? raw : (known ? (engineText || MIME[raw]) : (engineText || 'application/octet-stream'));
  const primary = isMime ? matches.join('\n') : (raw ? mime : '');

  const copy = async (value: string) => {
    if (!value) return;
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const found = isMime ? matches.length > 0 : known;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!primary} onClick={() => void copy(primary)}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!primary} onClick={() => primary && downloadBlob(new Blob([primary], { type: 'text/plain;charset=utf-8' }), 'mime-lookup.txt')}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={!raw ? undefined : found ? 'ok' : 'warn'}>
        {!raw
          ? c.inputPlaceholder
          : isMime
            ? (matches.length ? matches.length + ' ' + uiText(locale, '个扩展名', 'extension(s)') + ' · ' + raw : uiText(locale, '没有找到对应的扩展名', 'No extension found for this MIME type'))
            : (known ? mime : uiText(locale, '未知扩展名，默认 application/octet-stream', 'Unknown extension — defaulting to application/octet-stream'))}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '扩展名或 MIME', 'Extension or MIME type')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '扩展名或 MIME', 'Extension or MIME type')}</span>
              <input
                className="ws-input mono"
                type="text"
                placeholder="json  /  image/png"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </label>
            <div className="tk-toolbar" style={{ gridColumn: '1 / -1', gap: 6 }}>
              {COMMON.map((ext) => (
                <button key={ext} type="button" className="ws-mini-btn" onClick={() => tool.setText(ext)}>.{ext}</button>
              ))}
            </div>
          </div>
        </Card>
        <Card title={c.result} meta={raw ? (isMime ? uiText(locale, '反向查询', 'Reverse lookup') : uiText(locale, '正向查询', 'Forward lookup')) : undefined}>
          {!raw ? (
            <div className="tk-empty-hint">{uiText(locale, '输入扩展名（json、.png）或 MIME 类型（image/png）。', 'Type an extension (json, .png) or a MIME type (image/png).')}</div>
          ) : (
            <div style={{ padding: 16 }}>
              <div className="tk-result-grid">
                <div className="tk-result-tile">
                  <span>{uiText(locale, '查询方向', 'Lookup')}</span>
                  <strong style={{ fontSize: 16 }}>{isMime ? 'MIME → ' + uiText(locale, '扩展名', 'extension') : uiText(locale, '扩展名', 'Extension') + ' → MIME'}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '扩展名', 'Extension')}</span>
                  <strong className="mono" style={{ fontSize: 16, wordBreak: 'break-all' }}>{isMime ? (matches.length ? matches.join(', ') : '—') : raw}</strong>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>MIME</span>
                  <strong className="mono" style={{ fontSize: 16, wordBreak: 'break-all' }}>{mime}</strong>
                  <small>{found ? uiText(locale, '已匹配', 'matched') : uiText(locale, '未在 MIME 表中找到', 'Not found in the MIME table')}</small>
                </div>
              </div>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
