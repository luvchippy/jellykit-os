'use client';

import { useEffect, useMemo, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PRESETS: [string, string][] = [
  ['iPhone Safari', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'],
  ['Android Chrome', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36'],
  ['Windows Edge', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0'],
  ['macOS Safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15'],
];

function parseUserAgent(ua: string) {
  const pick = (re: RegExp) => { const m = ua.match(re); return m ? m[1] : ''; };
  let browser = 'Unknown';
  let version = '';
  if (/Edg\//.test(ua)) { browser = 'Edge'; version = pick(/Edg\/([\d.]+)/); }
  else if (/OPR\//.test(ua)) { browser = 'Opera'; version = pick(/OPR\/([\d.]+)/); }
  else if (/Firefox\//.test(ua)) { browser = 'Firefox'; version = pick(/Firefox\/([\d.]+)/); }
  else if (/Chrome\//.test(ua)) { browser = 'Chrome'; version = pick(/Chrome\/([\d.]+)/); }
  else if (/Safari\//.test(ua)) { browser = 'Safari'; version = pick(/Version\/([\d.]+)/) || pick(/Safari\/([\d.]+)/); }
  let engine = 'Unknown';
  if (/Edg\/|Chrome\/|Chromium\//.test(ua)) engine = 'Blink';
  else if (/Firefox\/|Gecko\//.test(ua)) engine = 'Gecko';
  else if (/AppleWebKit\//.test(ua)) engine = 'WebKit';
  let os = 'Unknown';
  if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT 6\.3/.test(ua)) os = 'Windows 8.1';
  else if (/Windows NT 6\.1/.test(ua)) os = 'Windows 7';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Android\s([\d.]+)/.test(ua)) os = 'Android ' + pick(/Android\s([\d.]+)/);
  else if (/iPhone OS ([\d_]+)/.test(ua)) os = 'iOS ' + pick(/iPhone OS ([\d_]+)/).replace(/_/g, '.');
  else if (/iPad/.test(ua)) os = 'iPadOS';
  else if (/Mac OS X ([\d_]+)/.test(ua)) os = 'macOS ' + pick(/Mac OS X ([\d_]+)/).replace(/_/g, '.');
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  let device: [string, string] = ['桌面', 'Desktop'];
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device = ['平板', 'Tablet'];
  else if (/Mobi|iPhone|Android/.test(ua)) device = ['手机', 'Mobile'];
  return { browser, version, engine, os, device };
}

/** User-Agent Inspector: editable UA string parsed live into browser, engine, OS and device tiles (T5). */
export default function UserAgentPage({ locale }: PageProps) {
  const tool = useTool('user-agent');
  const c = wsCopy(locale);
  const primed = useRef(false);
  useEffect(() => {
    if (!tool.spec || primed.current) return;
    primed.current = true;
    if (!tool.text) tool.setText(typeof navigator === 'undefined' ? '' : navigator.userAgent);
  }, [tool.spec, tool.text]);
  const parsed = useMemo(() => parseUserAgent(tool.text), [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('user-agent')!, locale);
  const raw = tool.result?.text || tool.text;
  const device = uiText(locale, parsed.device[0], parsed.device[1]);
  const browserLabel = parsed.browser === 'Unknown' ? uiText(locale, '未知', 'Unknown') : parsed.browser + (parsed.version ? ' ' + parsed.version : '');
  const engineLabel = parsed.engine === 'Unknown' ? uiText(locale, '未知', 'Unknown') : parsed.engine;
  const osLabel = parsed.os === 'Unknown' ? uiText(locale, '未知', 'Unknown') : parsed.os;
  const tiles: [string, string][] = [
    [uiText(locale, '浏览器', 'Browser'), browserLabel],
    [uiText(locale, '渲染引擎', 'Engine'), engineLabel],
    [uiText(locale, '操作系统', 'Operating system'), osLabel],
    [uiText(locale, '设备', 'Device'), device],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} export={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.text.trim() ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : tool.text.trim() ? browserLabel + ' · ' + osLabel + ' · ' + device : c.inputPlaceholder}
      </ToolStatus>
      <Center wide>
        <Card
          title={title}
          meta={tool.text.trim().length + ' ' + c.chars}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="ws-result-pad">
            <label className="ws-field">
              <span className="ws-field-label">User-Agent</span>
              <textarea
                className="ws-input ws-input-area mono"
                rows={3}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                placeholder="Mozilla/5.0 ..."
              />
            </label>
            <div className="tk-toolbar" style={{ marginTop: 12 }}>
              {PRESETS.map(([label, value]) => (
                <button key={label} className="ws-mini-btn" type="button" onClick={() => tool.setText(value)}>{label}</button>
              ))}
            </div>
          </div>
        </Card>
        <Card title={c.result} bodyClassName="tk-card-body--pad">
          {tool.text.trim() ? (
            <div className="tk-result-grid">
              {tiles.map(([label, value]) => (
                <div key={label} className="tk-result-tile">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
        <Card title={uiText(locale, '原始 User-Agent', 'Raw User-Agent')} bodyClassName="tk-card-body--flush">
          {raw ? <ResultPre>{raw}</ResultPre> : <div className="tk-empty-hint">{c.emptyResultTitle}</div>}
        </Card>
      </Center>
    </>
  );
}