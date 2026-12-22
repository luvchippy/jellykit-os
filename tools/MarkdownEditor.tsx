'use client';

import { useMemo, useState } from 'react';
import { marked } from 'marked';
import { copyText, downloadBlob } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WorkspaceActions, WorkspaceStatus, WsPanel } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: { editor: '编辑', split: '分屏', preview: '预览', copyHtml: '复制 HTML', exportMd: '导出 .md', placeholder: '在这里写 Markdown…', previewTitle: '预览', empty: '预览会显示在这里。', words: '词', chars: '字符', copied: '已复制', copy: '复制', html: 'HTML' },
  en: { editor: 'Editor', split: 'Split', preview: 'Preview', copyHtml: 'Copy HTML', exportMd: 'Export .md', placeholder: 'Write Markdown here…', previewTitle: 'Preview', empty: 'The preview appears here.', words: 'words', chars: 'characters', copied: 'Copied', copy: 'Copy', html: 'HTML' },
  ja: { editor: 'エディター', split: '分割', preview: 'プレビュー', copyHtml: 'HTML をコピー', exportMd: '.md をエクスポート', placeholder: 'ここに Markdown を書きます…', previewTitle: 'プレビュー', empty: 'ここにプレビューが表示されます。', words: '単語', chars: '文字', copied: 'コピーしました', copy: 'コピー', html: 'HTML' },
  ko: { editor: '편집', split: '분할', preview: '미리보기', copyHtml: 'HTML 복사', exportMd: '.md 내보내기', placeholder: '여기에 Markdown을 작성하세요…', previewTitle: '미리보기', empty: '여기에 미리보기가 표시됩니다.', words: '단어', chars: '문자', copied: '복사됨', copy: '복사', html: 'HTML' },
  ru: { editor: 'Редактор', split: 'Разделённый', preview: 'Предпросмотр', copyHtml: 'Копировать HTML', exportMd: 'Экспорт .md', placeholder: 'Пишите Markdown здесь…', previewTitle: 'Предпросмотр', empty: 'Здесь появится предпросмотр.', words: 'слов', chars: 'символов', copied: 'Скопировано', copy: 'Копировать', html: 'HTML' },
};

const SAMPLE = '# Привет, Markdown\n\nWrite on the left and preview on the right.\n\n- **Bold**, *italic* and `code`\n- [A link](https://jellykit.site/)\n\n```js\nconsole.log("Hello, Jellykit");\n```';

function sanitizeHtml(html: string): string {
  if (typeof window === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, iframe, object, embed, form').forEach((node) => node.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      if ((attr.name === 'href' || attr.name === 'src') && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  });
  return doc.body.innerHTML;
}

export function MarkdownEditor({ locale }: { locale: Locale }) {
  const t = COPY[locale] ?? COPY.en;
  const [text, setText] = useState(SAMPLE);
  const [view, setView] = useState<'editor' | 'split' | 'preview'>('split');
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      const raw = marked.parse(text, { async: false, gfm: true, breaks: true }) as string;
      return sanitizeHtml(raw);
    } catch { return ''; }
  }, [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = [...text].length;

  const copyHtml = async () => {
    await copyText(html);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  const exportMd = () => downloadBlob(new Blob([text], { type: 'text/markdown;charset=utf-8' }), 'document.md');

  const views: [typeof view, string][] = [['editor', t.editor], ['split', t.split], ['preview', t.preview]];

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" onClick={copyHtml}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? t.copied : t.copyHtml}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportMd}><Icon name="download" size={14} />{t.exportMd}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={text ? 'ok' : undefined} aria-hidden />{words} {t.words} · {chars} {t.chars}</WorkspaceStatus>
      <div className="ws-main">
        <div className="md-wrap">
          <div className="md-toolbar">
            <div className="ws-seg t4-seg" role="radiogroup" aria-label="View">
              {views.map(([key, label]) => <button key={key} type="button" role="radio" aria-checked={view === key} className="ws-seg-btn" data-on={view === key} onClick={() => setView(key)}>{label}</button>)}
            </div>
          </div>
          <div className="md-grid" data-view={view}>
            {view !== 'preview' && (
              <WsPanel title={t.editor}>
                <CodeEditor value={text} onChange={setText} language="markdown" placeholder={t.placeholder} ariaLabel={t.editor} className="ws-code-editor" wrap />
              </WsPanel>
            )}
            {view !== 'editor' && (
              <WsPanel title={t.previewTitle} meta={`${t.html} · ${chars}`}>
                <div className="md-preview">{html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="md-empty">{t.empty}</p>}</div>
              </WsPanel>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
