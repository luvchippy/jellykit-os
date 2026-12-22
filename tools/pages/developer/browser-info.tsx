'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LiveInfo { label: string; value: string; mono?: boolean; }
interface Capability { label: string; ok: boolean; }

const KEY_LABELS: Record<string, [string, string]> = {
  'user agent': ['User agent', 'User agent'],
  language: ['语言', 'Language'],
  platform: ['平台', 'Platform'],
  cores: ['CPU 核心数', 'CPU cores'],
  memory: ['内存', 'Memory'],
  screen: ['屏幕', 'Screen'],
  'pixel ratio': ['像素比', 'Pixel ratio'],
  timezone: ['时区', 'Time zone'],
};

/** Browser info: live browser, screen and capability tiles (T5). */
export default function BrowserInfoPage({ locale }: PageProps) {
  const tool = useTool('browser-info');
  const c = wsCopy(locale);
  const started = useRef(false);
  const [live, setLive] = useState<LiveInfo[]>([]);
  const [caps, setCaps] = useState<Capability[]>([]);

  useEffect(() => {
    if (tool.spec && !started.current) {
      started.current = true;
      void tool.run();
    }
  }, [tool.spec, tool.run]);

  useEffect(() => {
    const read = () => {
      const nav = navigator;
      let webgl = false;
      try {
        const canvas = document.createElement('canvas');
        webgl = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
      } catch {
        webgl = false;
      }
      let storage = false;
      try {
        storage = Boolean(window.localStorage);
      } catch {
        storage = false;
      }
      setLive([
        { label: uiText(locale, '视口', 'Viewport'), value: window.innerWidth + ' x ' + window.innerHeight, mono: true },
        { label: uiText(locale, '在线状态', 'Online'), value: nav.onLine ? uiText(locale, '在线', 'Online') : uiText(locale, '离线', 'Offline') },
        { label: uiText(locale, 'Cookie', 'Cookies'), value: nav.cookieEnabled ? uiText(locale, '已启用', 'Enabled') : uiText(locale, '已禁用', 'Disabled') },
        { label: uiText(locale, '触控点数', 'Touch points'), value: String(nav.maxTouchPoints ?? 0), mono: true },
        { label: uiText(locale, '颜色深度', 'Color depth'), value: String(screen.colorDepth) + '-bit', mono: true },
        { label: uiText(locale, '厂商', 'Vendor'), value: nav.vendor || '—' },
      ]);
      setCaps([
        { label: uiText(locale, '剪贴板 API', 'Clipboard API'), ok: 'clipboard' in nav },
        { label: uiText(locale, '系统分享', 'Web Share'), ok: 'share' in nav },
        { label: uiText(locale, '摄像头/麦克风', 'Camera / microphone'), ok: 'mediaDevices' in nav },
        { label: uiText(locale, '地理位置', 'Geolocation'), ok: 'geolocation' in nav },
        { label: uiText(locale, 'Service Worker', 'Service Worker'), ok: 'serviceWorker' in nav },
        { label: uiText(locale, '通知', 'Notifications'), ok: 'Notification' in window },
        { label: uiText(locale, 'WebGL', 'WebGL'), ok: webgl },
        { label: uiText(locale, 'WebAssembly', 'WebAssembly'), ok: typeof WebAssembly !== 'undefined' },
        { label: uiText(locale, '本地存储', 'Local storage'), ok: storage },
        { label: uiText(locale, '触摸屏', 'Touch screen'), ok: (nav.maxTouchPoints ?? 0) > 0 },
      ]);
    };
    read();
    window.addEventListener('resize', read);
    window.addEventListener('online', read);
    window.addEventListener('offline', read);
    return () => {
      window.removeEventListener('resize', read);
      window.removeEventListener('online', read);
      window.removeEventListener('offline', read);
    };
  }, [locale]);

  if (!tool.spec) return <ToolLoading />;

  const rows = (tool.result?.text ?? '').split('\n').map((line) => {
    const idx = line.indexOf(':');
    return idx > 0 ? { key: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() } : null;
  }).filter((row): row is { key: string; value: string } => Boolean(row));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? rows.length + ' ' + uiText(locale, '项浏览器信息', 'browser details') : c.emptyResultBody}
      </ToolStatus>
      <Center wide>
        <Card title={uiText(locale, '浏览器信息', 'Browser info')} meta={rows.length ? rows.length + ' + ' + live.length : undefined}>
          {rows.length || live.length ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              {rows.map((row) => {
                const pair = KEY_LABELS[row.key];
                const label = pair ? uiText(locale, pair[0], pair[1]) : row.key;
                const wide = row.key === 'user agent';
                return (
                  <div className="tk-result-tile" key={row.key} style={wide ? { gridColumn: '1 / -1' } : undefined}>
                    <span>{label}</span>
                    <strong className={wide ? 'mono' : undefined} style={wide ? { fontSize: 12.5, lineHeight: 1.5, wordBreak: 'break-word' } : undefined}>{row.value}</strong>
                  </div>
                );
              })}
              {live.map((item) => (
                <div className="tk-result-tile" key={item.label}>
                  <span>{item.label}</span>
                  <strong className={item.mono ? 'mono' : undefined}>{item.value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
        </Card>
        <Card title={uiText(locale, '能力检测', 'Capabilities')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 14 }}>
            {caps.map((cap) => (
              <span key={cap.label} className="chip" style={cap.ok ? { borderColor: 'var(--accent-2)', color: 'var(--accent)' } : undefined}>
                {cap.ok ? '✓' : '✗'} {cap.label}
              </span>
            ))}
          </div>
        </Card>
      </Center>
    </>
  );
}
