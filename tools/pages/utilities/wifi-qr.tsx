'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Wi-Fi QR Code: scannable join code with SSID, password and encryption in the rail (T6). */
export default function WifiQrPage({ locale }: PageProps) {
  const tool = useTool('wifi-qr');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const img = tool.result?.images?.[0] ?? '';
  const ssid = tool.text.trim();
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : img ? 'ok' : undefined}>
        {tool.error ? tool.error : img ? uiText(locale, '已生成 Wi-Fi 二维码', 'Wi-Fi QR code ready') : c.emptyResultBody}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title="Wi-Fi" meta={img ? 'QR · PNG' : tool.busy ? c.running : undefined}>
            <div className="tk-frame-canvas" style={{ flex: 1 }}>
              {img ? (
                <>
                  <img className="tk-canvas" src={img} alt="Wi-Fi QR" />
                  {out ? <pre className="tk-code" style={{ width: 'min(480px, 100%)', borderRadius: 10 }}>{out}</pre> : null}
                </>
              ) : (
                <div className="tk-empty-hint">{c.emptyResultBody}</div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '网络', 'Network')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '网络名称（SSID）', 'Network name (SSID)')}</span>
              <input className="ws-input" value={tool.text} placeholder="MyWiFi" onChange={(e) => tool.setText(e.target.value)} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '安全', 'Security')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="password" />
            <FieldControl tool={tool} locale={locale} name="encryption" />
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">
            {ssid
              ? uiText(locale, '访客扫码即可看到网络名称并连接，无需手动输入密码。', 'Guests scan to see the network and join without typing the password.')
              : uiText(locale, '填写网络名称后即可生成二维码。', 'Enter a network name to generate the code.')}
          </p>
        </WsSection>
      </WsAside>
    </>
  );
}
