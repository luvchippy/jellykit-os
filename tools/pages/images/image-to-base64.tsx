'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Mode = 'uri' | 'css' | 'html';

/** Image to Base64: engine encodes a PNG data URI; pick a ready-to-paste Data URI, CSS or HTML form. */
export default function ImageToBase64Page({ locale }: PageProps) {
  const tool = useTool('image-to-base64');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [mode, setMode] = useState<Mode>('uri');
  const [dataUri, setDataUri] = useState('');
  const [copied, setCopied] = useState(false);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setDataUri(''); return; }
    let alive = true;
    outFile.blob.text()
      .then((text) => { if (alive) setDataUri(text.trim()); })
      .catch(() => { if (alive) setDataUri(''); });
    return () => { alive = false; };
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-to-base64')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const cssSnippet = dataUri ? `.image {\n  background-image: url("${dataUri}");\n  background-size: cover;\n  background-position: center;\n}` : '';
  const htmlSnippet = dataUri ? `<img src="${dataUri}" alt="">` : '';
  const output = mode === 'uri' ? dataUri : mode === 'css' ? cssSnippet : htmlSnippet;
  const suffix = mode === 'uri' ? 'base64.txt' : mode === 'css' ? 'base64.css' : 'base64.html';
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'image';

  const copy = async () => {
    if (!output) return;
    const ok = await copyText(output);
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };
  const download = () => {
    if (!output) return;
    downloadBlob(new Blob([output], { type: mode === 'css' ? 'text/css;charset=utf-8' : mode === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8' }), `${baseName}-${suffix}`);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!output} onClick={() => void copy()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!output} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : dataUri ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : dataUri ? `${mode === 'uri' ? 'Data URI' : mode === 'css' ? 'CSS' : 'HTML'} · ${[...dataUri].length} ${c.chars}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={pick} />}
              {hasFile && srcUrl && (
                <>
                  <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换图片', 'Replace image')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, 'Base64 结果', 'Base64 output')}
              meta={dataUri ? `${[...dataUri].length} ${c.chars}` : tool.busy ? c.running : undefined}
              tools={output ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {dataUri ? (
                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 12, gap: 10 }}>
                  <div className="ws-preview-fill" style={{ flex: '0 0 170px', minHeight: 110 }}>
                    <img src={dataUri} alt={title} />
                  </div>
                  <textarea className="t4-textarea" readOnly aria-label={title} value={output} spellCheck={false} wrap="off" style={{ flex: 1, minHeight: 140, border: '1px solid var(--edge)', borderRadius: 10 }} />
                </div>
              ) : (
                <WsEmpty icon="code" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '输出形式', 'Output format')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '输出形式', 'Output format')}>
            {(['uri', 'css', 'html'] as Mode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className="ws-seg-btn" data-on={mode === m} onClick={() => setMode(m)}>
                {m === 'uri' ? 'Data URI' : m === 'css' ? 'CSS' : 'HTML'}
              </button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '体积', 'Size')}>
          <div className="ws-fields">
            <ResultRow label={uiText(locale, '原图', 'Original')} value={file ? formatBytes(file.size) : '—'} />
            <ResultRow label={uiText(locale, 'Base64 长度', 'Base64 length')} value={dataUri ? `${[...dataUri].length}` : '—'} />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '引擎会把图片重新编码为 PNG 再转 Base64，体积通常比原图大约三分之一。', 'The engine re-encodes as PNG before Base64, so output is usually about a third larger than the source.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!output} onClick={() => void copy()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!output} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
