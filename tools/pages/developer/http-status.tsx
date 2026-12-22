'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const CODES = [200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 405, 409, 418, 422, 429, 500, 502, 503];

/** HTTP Status Codes: type or pick a status code and read its meaning (T5). */
export default function HttpStatusPage({ locale }: PageProps) {
  const tool = useTool('http-status');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('http-status')!, locale);
  const out = tool.result?.text ?? '';
  const [head = '', ...rest] = out.split(' · ');
  const space = head.indexOf(' ');
  const code = space > 0 ? head.slice(0, space) : head;
  const phrase = space > 0 ? head.slice(space + 1) : '';
  const category = rest.join(' · ');
  const first = Number(code.charAt(0));
  const tone: 'ok' | 'warn' | 'error' | undefined = out ? (first === 2 ? 'ok' : first === 3 ? 'warn' : 'error') : undefined;
  const current = tool.text.trim();
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tone}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta={uiText(locale, '状态码', 'Status code')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '状态码', 'Status code')}</span>
            <input
              className="ws-input"
              inputMode="numeric"
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
              placeholder="404"
              style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700 }}
            />
          </label>
          <div style={{ marginTop: 16 }}>
            <span className="ws-field-label" style={{ display: 'block', marginBottom: 8 }}>{uiText(locale, '常用状态码', 'Common codes')}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CODES.map((n) => {
                const on = String(n) === current;
                return (
                  <button
                    key={n}
                    type="button"
                    className="ws-mini-btn"
                    aria-pressed={on}
                    style={on ? { background: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' } : undefined}
                    onClick={() => tool.setText(String(n))}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={category || undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {out ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 'clamp(44px, 9vw, 64px)', fontWeight: 800, lineHeight: 1, color: 'var(--ink)' }}>{code}</strong>
              <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>{phrase}</span>
              <span className="tk-note">{category}</span>
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
