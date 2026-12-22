'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const utf8 = (value: string) => new TextEncoder().encode(value).length;

function sanitizeSvg(source: string): { svg: string; error: string } {
  if (typeof DOMParser === 'undefined') return { svg: '', error: '' };
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || doc.getElementsByTagName('parsererror').length > 0 || root.tagName.toLowerCase() !== 'svg') {
    return { svg: '', error: 'invalid' };
  }
  doc.querySelectorAll('script, foreignObject').forEach((node) => node.remove());
  const nodes = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const node of nodes) {
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) node.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'xlink:href') && /^\s*(javascript:|data:text\/html|https?:|\/\/)/i.test(attr.value)) node.removeAttribute(attr.name);
    }
  }
  return { svg: new XMLSerializer().serializeToString(root), error: '' };
}

/** SVG Viewer: edit SVG on the left, see a script-stripped safe preview plus the engine output on the right (T4). */
export default function SvgToolsPage({ locale }: PageProps) {
  const tool = useTool('svg-tools');
  const c = wsCopy(locale);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!tool.text.trim()) {
      setPreviewUrl('');
      setError('');
      return;
    }
    const result = sanitizeSvg(tool.text);
    if (result.error) {
      setPreviewUrl('');
      setError(uiText(locale, '无法解析 SVG，请检查语法。', 'Could not parse this SVG. Check the syntax.'));
      return;
    }
    const url = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
    setPreviewUrl(url);
    setError('');
    return () => URL.revokeObjectURL(url);
  }, [tool.text, locale]);

  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const bytes = utf8(tool.text);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || error ? 'error' : previewUrl ? 'ok' : undefined}>
        {tool.error ? tool.error : error ? error : previewUrl ? uiText(locale, '预览已更新', 'Preview updated') + ' · ' + bytes + ' B' : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title="SVG"
              meta={bytes + ' B · ' + lines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label="SVG"
                placeholder="<svg viewBox='0 0 100 100'>…</svg>"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={uiText(locale, '安全预览', 'Safe preview')}
              meta={previewUrl ? bytes + ' B' : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 160, overflow: 'hidden' }}>
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={uiText(locale, 'SVG 预览', 'SVG preview')}
                    style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: 10 }}
                  />
                ) : (
                  <span className="tk-quiet" style={{ fontSize: 12, padding: 12, textAlign: 'center' }}>
                    {error || uiText(locale, '在左侧粘贴 SVG 开始预览', 'Paste SVG on the left to preview it')}
                  </span>
                )}
              </div>
              <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '34%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{out || c.emptyResultTitle}</pre>
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
