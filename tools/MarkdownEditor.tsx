'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { uiText } from '@/lib/custom-i18n';
import type { Locale } from '@/lib/i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsPanel } from '@/components/Workspace';

const SAMPLE_ZH = [
  '# 本地 Markdown 工作区',
  '',
  '在这里写 **Markdown**，右侧实时显示安全过滤后的 HTML 与 KaTeX 公式：$E = mc^2$。',
  '',
  '$$',
  '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}',
  '$$',
  '',
  '- 纯本地处理，不上传服务器',
  '- DOMPurify 即时净化',
].join('\n');

const SAMPLE_EN = [
  '# Local Markdown Workspace',
  '',
  'Write **Markdown** with live sanitized HTML and KaTeX math: $E = mc^2$.',
  '',
  '$$',
  '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}',
  '$$',
  '',
  '- Zero server uploads',
  '- Instant DOMPurify sanitization',
].join('\n');

const SAMPLE = { zh: SAMPLE_ZH, en: SAMPLE_EN };

function renderKatexMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, { displayMode, throwOnError: false, strict: false, output: 'htmlAndMathml' });
  } catch {
    return `<code>${tex}</code>`;
  }
}

/** Pulls $$...$$ and $...$ out before marked runs, then swaps in KaTeX HTML. */
function preprocessMath(markdown: string): { source: string; placeholders: Map<string, string> } {
  const placeholders = new Map<string, string>();
  let index = 0;
  const codeBlocks: string[] = [];
  let text = markdown.replace(/```[\s\S]*?```|`[^`\n]+`/g, (match) => {
    const token = `@@JKCODE_${codeBlocks.length}@@`;
    codeBlocks.push(match);
    return token;
  });
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_match, expr: string) => {
    const token = `@@JKMATH_${index++}@@`;
    placeholders.set(token, `<div class="jk-katex-block">${renderKatexMath(expr.trim(), true)}</div>`);
    return token;
  });
  text = text.replace(/(?<!\\)\$([^\s$][^$\n]*?[^\s$]|[^\s$])\$/g, (_match, expr: string) => {
    const token = `@@JKMATH_${index++}@@`;
    placeholders.set(token, renderKatexMath(expr.trim(), false));
    return token;
  });
  text = text.replace(/@@JKCODE_(\d+)@@/g, (_match, n: string) => codeBlocks[Number(n)] ?? '');
  return { source: text, placeholders };
}

function renderMarkdown(source: string, gfm: boolean, breaks: boolean): string {
  if (typeof window === 'undefined') return '';
  try {
    const { source: prepared, placeholders } = preprocessMath(source);
    let html = marked.parse(prepared, { async: false, gfm, breaks }) as string;
    for (const [token, rendered] of placeholders.entries()) {
      html = html.split(token).join(rendered);
    }
    return DOMPurify.sanitize(html, {
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick'],
    });
  } catch {
    return '';
  }
}

const COPY = {
  zh: {
    editor: 'Markdown 输入', preview: '实时预览', split: '分屏', onlyEditor: '仅编辑', onlyPreview: '仅预览',
    gfm: 'GFM', breaks: '换行', copy: '复制', copied: '已复制', download: '下载 .md',
    load: '载入', sample: '示例', clear: '清空', placeholder: '在这里写 Markdown…', empty: '预览会显示在这里。',
    words: '词', chars: '字符', lines: '行', previewBadge: 'HTML',
  },
  en: {
    editor: 'Markdown Input', preview: 'Live Preview', split: 'Split', onlyEditor: 'Editor', onlyPreview: 'Preview',
    gfm: 'GFM', breaks: 'Line breaks', copy: 'Copy', copied: 'Copied', download: 'Download .md',
    load: 'Load', sample: 'Sample', clear: 'Clear', placeholder: 'Write Markdown here…', empty: 'The preview appears here.',
    words: 'words', chars: 'chars', lines: 'lines', previewBadge: 'HTML',
  },
};

type Copy = { [K in keyof typeof COPY.en]: string };

function getCopy(locale: Locale): Copy {
  if (locale === 'zh') return COPY.zh;
  const base: Copy = COPY.en;
  return Object.fromEntries(
    Object.keys(base).map((k) => [k, uiText(locale, (COPY.zh as Record<string, string>)[k], (base as Record<string, string>)[k])]),
  ) as Copy;
}

function sampleFor(locale: Locale): string {
  return locale === 'zh' ? SAMPLE.zh : SAMPLE.en;
}

export function MarkdownEditor({ locale }: { locale: Locale }) {
  const t = getCopy(locale);
  const [text, setText] = useState(() => sampleFor(locale));
  const [gfm, setGfm] = useState(true);
  const [breaks, setBreaks] = useState(false);
  const [view, setView] = useState<'split' | 'editor' | 'preview'>('split');
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Render Markdown only after hydration so the server HTML and the first client
  // render match (DOMPurify needs a browser DOM).
  useEffect(() => { setMounted(true); }, []);
  const html = useMemo(() => (mounted ? renderMarkdown(text, gfm, breaks) : ''), [mounted, text, gfm, breaks]);
  const words = useMemo(() => (text.trim() ? text.trim().split(/\s+/).length : 0), [text]);
  const lines = useMemo(() => (text ? text.split(/\r?\n/).length : 0), [text]);
  const chars = useMemo(() => [...text].length, [text]);

  const copyHtml = useCallback(async () => {
    if (!html) return;
    await copyText(html);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }, [html]);

  const download = () => downloadBlob(new Blob([text], { type: 'text/markdown;charset=utf-8' }), 'document.md');

  const onFile = async (file: File | null | undefined) => {
    if (!file) return;
    setText(await file.text());
  };

  const views: [typeof view, string][] = [['split', t.split], ['editor', t.onlyEditor], ['preview', t.onlyPreview]];

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" onClick={copyHtml} disabled={!html}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? t.copied : t.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={download}>
          <Icon name="download" size={14} />{t.download}
        </button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={text ? 'ok' : undefined} aria-hidden />
        {words} {t.words} · {chars} {t.chars} · {lines} {t.lines}
      </WorkspaceStatus>
      <div className="ws-main md-workspace">
        <div className="md-shell">
          <div className="md-head">
            <div className="md-switch" role="tablist" aria-label={t.preview}>
              {views.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={view === key} data-on={view === key} className="md-switch-btn" onClick={() => setView(key)}>{label}</button>
              ))}
            </div>
            <div className="md-options">
              <label className="md-check"><input type="checkbox" checked={gfm} onChange={(e) => setGfm(e.target.checked)} /><span>{t.gfm}</span></label>
              <label className="md-check"><input type="checkbox" checked={breaks} onChange={(e) => setBreaks(e.target.checked)} /><span>{t.breaks}</span></label>
            </div>
            <div className="md-actions">
              <input ref={fileRef} type="file" accept=".md,.markdown,.txt" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
              <button className="md-btn" type="button" onClick={() => fileRef.current?.click()}><Icon name="folder" size={14} />{t.load}</button>
              <button className="md-btn" type="button" onClick={() => setText(sampleFor(locale))}><Icon name="wand" size={14} />{t.sample}</button>
              <button className="md-btn" type="button" onClick={() => setText('')}><Icon name="trash" size={14} />{t.clear}</button>
            </div>
          </div>
          <div className="md-grid" data-view={view}>
            <WsPanel title={t.editor} meta={`${lines} ${t.lines}`} className="md-panel">
              <textarea
                className="md-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                aria-label={t.editor}
                placeholder={t.placeholder}
              />
            </WsPanel>
            <WsPanel title={t.preview} meta={t.previewBadge} className="md-panel">
              <div id="md-preview-pane" className="md-preview">
                {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="md-empty">{t.empty}</p>}
              </div>
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
