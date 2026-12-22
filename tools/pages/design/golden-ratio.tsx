'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Card, Center, CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PHI = 1.6180339887;
const LEVELS = [-2, -1, 0, 1, 2, 3, 4];

/** Golden Ratio Calculator: split a value by φ and grow a golden type scale (T5). */
export default function GoldenRatioPage({ locale }: PageProps) {
  const tool = useTool('golden-ratio');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const n = Number(tool.text);
  const valid = Number.isFinite(n) && n > 0;
  const out = tool.result?.text ?? '';
  const fields: Record<string, string> = {};
  out.split('\n').forEach((line) => { const i = line.indexOf(':'); if (i > 0) fields[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
  const base = valid ? n : 1000;
  const scale = LEVELS.map((level) => ({ level, px: base * Math.pow(PHI, level) }));
  const css = scale.map(({ level, px }) => `--phi-${level < 0 ? 'm' + Math.abs(level) : level}: ${px.toFixed(2)}px;`).join('\n');
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : valid ? 'ok' : 'warn'}>
        {valid ? `a = ${fields.a ?? base} · b = ${fields.b ?? (base * PHI).toFixed(2)} · a + b = ${fields.sum ?? (base * (1 + PHI)).toFixed(2)}` : uiText(locale, '请输入大于 0 的数值', 'Enter a number greater than 0')}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '基准值', 'Base value')} meta="φ = 1.6180339887">
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '数值 (a)', 'Value (a)')}</span>
              <input className="ws-input mono" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '0 16px 16px' }}>
            {[100, 320, 400, 800, 1000, 1440].map((v) => (
              <button key={v} type="button" className={'btn' + (Number(tool.text) === v ? ' btn-primary' : '')} style={{ height: 28, padding: '0 10px', fontSize: 11.5 }} onClick={() => tool.setText(String(v))}>{v}</button>
            ))}
          </div>
        </Card>
        <Card title={c.result}>
          {valid ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile"><span>a</span><strong className="mono">{fields.a ?? String(base)}</strong><small>{uiText(locale, '短边', 'shorter side')}</small></div>
              <div className="tk-result-tile"><span>b = a × φ</span><strong className="mono">{fields.b ?? (base * PHI).toFixed(2)}</strong><small>{uiText(locale, '长边', 'longer side')}</small></div>
              <div className="tk-result-tile"><span>a + b</span><strong className="mono">{fields.sum ?? (base * (1 + PHI)).toFixed(2)}</strong><small>{uiText(locale, '总和', 'total')}</small></div>
              <div className="tk-result-tile"><span>φ</span><strong className="mono">{fields.phi ?? String(PHI)}</strong><small>{uiText(locale, '黄金比例', 'golden ratio')}</small></div>
            </div>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '请输入大于 0 的数值', 'Enter a number greater than 0')}</div>
          )}
        </Card>
        <Card title={uiText(locale, '黄金比例字号阶梯', 'Golden type scale')} tools={<CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!valid} />}>
          {valid ? (
            <>
              {scale.map(({ level, px }) => (
                <div key={level} className="tk-result-row">
                  <span>{uiText(locale, '层级', 'Level')} {level > 0 ? '+' + level : level}</span>
                  <strong className="mono">{px.toFixed(2)}px</strong>
                </div>
              ))}
              <pre className="tk-code">{css}</pre>
            </>
          ) : (
            <div className="tk-empty-hint">{uiText(locale, '输入有效数值后生成阶梯', 'Enter a valid value to generate the scale')}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
