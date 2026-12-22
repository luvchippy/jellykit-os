'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Device { name: string; w: number; h: number }

/** Viewport Unit Calculator: live window metrics, common device conversions and the engine report (T5). */
export default function ViewportCalculatorPage({ locale }: PageProps) {
  const tool = useTool('viewport-calculator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const [vp, setVp] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const devices: Device[] = out.split(/\r?\n/).map((line) => {
    const m = line.match(/^([^:]+):\s*(\d+)\s*[×x]\s*(\d+)/);
    if (!m || m[1] === 'Your viewport') return null;
    return { name: m[1], w: Number(m[2]), h: Number(m[3]) };
  }).filter((item): item is Device => item !== null);
  const fmt = (value: number) => value.toFixed(2) + 'px';
  const ready = vp.w > 0 && vp.h > 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : ready ? 'ok' : undefined}>
        {tool.error ? tool.error : ready ? vp.w + ' × ' + vp.h + ' · 1vw = ' + fmt(vp.w / 100) : c.inputPlaceholder}
      </ToolStatus>
      <Center wide>
        <Card title={uiText(locale, '当前视口', 'Current viewport')} meta={ready ? vp.w + ' × ' + vp.h : '—'}>
          <div className="tk-result-grid" style={{ padding: 16 }}>
            <div className="tk-result-tile">
              <span>{specText(locale, 'Width')}</span>
              <strong>{ready ? vp.w + 'px' : '—'}</strong>
              <small>{uiText(locale, '窗口内宽', 'inner width')}</small>
            </div>
            <div className="tk-result-tile">
              <span>{specText(locale, 'Height')}</span>
              <strong>{ready ? vp.h + 'px' : '—'}</strong>
              <small>{uiText(locale, '窗口内高', 'inner height')}</small>
            </div>
            <div className="tk-result-tile">
              <span>1vw</span>
              <strong>{ready ? fmt(vp.w / 100) : '—'}</strong>
              <small>1% {uiText(locale, '视口宽度', 'viewport width')}</small>
            </div>
            <div className="tk-result-tile">
              <span>1vh</span>
              <strong>{ready ? fmt(vp.h / 100) : '—'}</strong>
              <small>1% {uiText(locale, '视口高度', 'viewport height')}</small>
            </div>
            <div className="tk-result-tile">
              <span>1vmin</span>
              <strong>{ready ? fmt(Math.min(vp.w, vp.h) / 100) : '—'}</strong>
              <small>{uiText(locale, '较小边', 'shorter side')}</small>
            </div>
            <div className="tk-result-tile">
              <span>1vmax</span>
              <strong>{ready ? fmt(Math.max(vp.w, vp.h) / 100) : '—'}</strong>
              <small>{uiText(locale, '较大边', 'longer side')}</small>
            </div>
          </div>
        </Card>
        <Card title={uiText(locale, '常见设备', 'Common viewports')} meta={devices.length ? devices.length + ' ' + uiText(locale, '种', 'devices') : undefined}>
          {devices.length ? (
            <div>
              {devices.map((d) => (
                <div key={d.name} className="tk-result-row">
                  <span>{d.name} · {d.w} × {d.h}</span>
                  <strong className="mono" style={{ fontSize: 12 }}>
                    vw {fmt(d.w / 100)} · vh {fmt(d.h / 100)} · vmin {fmt(Math.min(d.w, d.h) / 100)} · vmax {fmt(Math.max(d.w, d.h) / 100)}
                  </strong>
                </div>
              ))}
            </div>
          ) : null}
          <ResultPre>{out || c.emptyResultTitle}</ResultPre>
        </Card>
      </Center>
    </>
  );
}
