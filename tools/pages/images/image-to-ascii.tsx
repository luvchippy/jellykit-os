'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Mode = 'plain' | 'blocks' | 'color';

/** Image to ASCII Art: plain ramp text from the engine, plus Unicode block and coloured HTML art generated in canvas. */
export default function ImageToAsciiPage({ locale }: PageProps) {
  const tool = useTool('image-to-ascii');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [mode, setMode] = useState<Mode>('plain');
  const [engineText, setEngineText] = useState('');
  const [custom, setCustom] = useState<{ text: string; html: string; w: number; h: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const width = Number(tool.opts.width) || 100;

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setEngineText(''); return; }
    let alive = true;
    outFile.blob.text().then((text) => { if (alive) setEngineText(text); }).catch(() => { if (alive) setEngineText(''); });
    return () => { alive = false; };
  }, [outFile]);

  useEffect(() => {
    if (!file || mode === 'plain') { setCustom(null); return; }
    let alive = true;
    (async () => {
      const bmp = await createImageBitmap(file);
      const w = Math.max(20, Math.min(300, width));
      const h = Math.max(1, Math.round((bmp.height / bmp.width) * w * 0.5));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      bmp.close();
      if (mode === 'blocks') {
        const ramp = ' ░▒▓█';
        let text = '';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
            text += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
          }
          text += '\n';
        }
        if (alive) setCustom({ text, html: '', w, h });
      } else {
        let body = '';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const hex = '#' + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
            body += `<span style="color:${hex}">█</span>`;
          }
          body += '\n';
        }
        const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#0b0b12}pre{margin:0;padding:12px;font:12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre;overflow:auto;color:#fff}</style></head><body><pre>${body}</pre></body></html>`;
        if (alive) setCustom({ text: '', html, w, h });
      }
    })().catch(() => { if (alive) setCustom(null); });
    return () => { alive = false; };
  }, [file, mode, width]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-to-ascii')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const content = mode === 'plain' ? engineText : mode === 'blocks' ? custom?.text ?? '' : custom?.html ?? '';
  const plainLines = engineText ? engineText.replace(/\n$/, '').split('\n') : [];
  const modeLabel = mode === 'plain' ? uiText(locale, '纯文本', 'Text') : mode === 'blocks' ? uiText(locale, '方块字', 'Blocks') : uiText(locale, '彩色 HTML', 'Colored HTML');
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'image';
  const ext = mode === 'color' ? 'html' : 'txt';

  const copy = async () => {
    if (!content) return;
    const ok = await copyText(content);
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };
  const download = () => {
    if (!content) return;
    downloadBlob(new Blob([content], { type: mode === 'color' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8' }), `${baseName}-ascii.${ext}`);
  };
  const dims = mode === 'plain'
    ? (plainLines.length ? `${plainLines[0]?.length ?? 0} × ${plainLines.length}` : '')
    : custom ? `${custom.w} × ${custom.h}` : '';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!content} onClick={() => void copy()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!content} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : content ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : content ? `${modeLabel} · ${dims} · ${[...content].length} ${c.chars}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatName(file!) : undefined}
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
              title={uiText(locale, '字符画', 'ASCII art')}
              meta={dims || (tool.busy ? c.running : undefined)}
              tools={content ? (
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copy()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {content ? (
                mode === 'color' ? (
                  <iframe title={title} srcDoc={content} sandbox="" style={{ flex: 1, width: '100%', minHeight: 0, border: 0, background: '#0b0b12' }} />
                ) : (
                  <pre className="tk-code" style={{ flex: 1, minHeight: 0, overflow: 'auto', margin: 0, whiteSpace: 'pre', fontSize: 10, lineHeight: 1 }}>{content}</pre>
                )
              ) : (
                <WsEmpty icon="type" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '字符画风格', 'Art style')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '字符画风格', 'Art style')}>
            {(['plain', 'blocks', 'color'] as Mode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className="ws-seg-btn" data-on={mode === m} onClick={() => setMode(m)}>
                {m === 'plain' ? uiText(locale, '文本', 'Text') : m === 'blocks' ? uiText(locale, '方块', 'Blocks') : 'HTML'}
              </button>
            ))}
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '纯文本使用引擎输出的字符梯度；方块与彩色 HTML 由页面在 Canvas 中实时生成。', 'Plain text uses the engine ramp output; Unicode blocks and coloured HTML are built live in canvas on this page.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '宽度与字符梯度', 'Width & ramp')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="chars" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!content} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}

function formatName(file: File): string {
  return `${file.name} · ${Math.max(1, Math.round(file.size / 1024))} KB`;
}
