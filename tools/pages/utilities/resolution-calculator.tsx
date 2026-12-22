'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Resolution Calculator: megapixels, aspect ratio and 16:9 height (T5). */
export default function ResolutionCalculatorPage({ locale }: PageProps) {
  const tool = useTool('resolution-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const parts = tool.text.split(/[x×]/i);
  const wRaw = (parts[0] ?? '').trim();
  const hRaw = (parts[1] ?? '').trim();
  const w = Number(wRaw);
  const h = Number(hRaw);
  const valid = wRaw !== '' && hRaw !== '' && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0;
  const lines = out.split('\n');
  const getLine = (key: string) => {
    const line = lines.find((l) => l.startsWith(key + ':'));
    return line ? line.slice(key.length + 1).trim() : '';
  };
  const megapixels = getLine('megapixels');
  const aspect = getLine('aspect');
  const h169Match = out.match(/16:9 height at \d+: (\d+)/);
  const h169 = h169Match ? h169Match[1] : '';
  const ratio = valid ? (() => { const g = gcd(Math.round(w), Math.round(h)) || 1; return w % 1 === 0 && h % 1 === 0 ? (w / g) + ':' + (h / g) : w + ':' + h; })() : '—';
  const setPart = (which: 'w' | 'h', value: string) => {
    const nextW = which === 'w' ? value : wRaw;
    const nextH = which === 'h' ? value : hRaw;
    tool.setText(nextW + 'x' + nextH);
  };
  const presets: [string, string][] = [
    ['1920×1080', '1920x1080'], ['2560×1440', '2560x1440'], ['3840×2160', '3840x2160'],
    ['1280×720', '1280x720'], ['1080×1920', '1080x1920'], ['1080×1080', '1080x1080'],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : valid ? 'ok' : tool.result?.tone === 'warn' ? 'warn' : undefined}>
        {tool.error ? tool.error : valid ? w + ' × ' + h + ' · ' + megapixels + ' MP' : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '尺寸', 'Dimensions')} meta="W × H">
          <FieldGrid cols={2}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '宽度 (px)', 'Width (px)')}</span>
              <input className="ws-input" type="number" min={1} value={wRaw} onChange={(e) => setPart('w', e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '高度 (px)', 'Height (px)')}</span>
              <input className="ws-input" type="number" min={1} value={hRaw} onChange={(e) => setPart('h', e.target.value)} />
            </label>
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            {presets.map(([label, value]) => (
              <button key={value} className="ws-mini-btn" type="button" onClick={() => tool.setText(value)}>{label}</button>
            ))}
          </div>
        </Card>
        <Card title={c.result}>
          {valid ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '分辨率', 'Resolution')}</span>
                  <strong className="mono">{w} × {h}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '百万像素', 'Megapixels')}</span>
                  <strong className="mono">{megapixels || '—'} MP</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '宽高比', 'Aspect ratio')}</span>
                  <strong className="mono">{ratio}</strong>
                  <small>= {aspect || '—'}</small>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '16:9 对应高度', '16:9 height')}</span>
                  <strong className="mono">{h169 || '—'} px</strong>
                </div>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
