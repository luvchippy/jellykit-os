'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Contact QR Code (vCard): scannable QR preview with contact fields in the rail (T6). */
export default function VcardQrPage({ locale }: PageProps) {
  const tool = useTool('vcard-qr');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const img = tool.result?.images?.[0] ?? '';
  const name = tool.text.trim();
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : img ? 'ok' : undefined}>
        {tool.error ? tool.error : img ? uiText(locale, '已生成联系人二维码', 'Contact QR code ready') : c.emptyResultBody}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title="vCard" meta={img ? 'QR · PNG' : tool.busy ? c.running : undefined}>
            <div className="tk-frame-canvas" style={{ flex: 1 }}>
              {img ? (
                <>
                  <img className="tk-canvas" src={img} alt="vCard QR" />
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
        <WsSection title={uiText(locale, '联系人', 'Contact')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '姓名', 'Name')}</span>
              <input className="ws-input" value={tool.text} placeholder="Ada Lovelace" onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="phone" />
            <FieldControl tool={tool} locale={locale} name="email" />
            <FieldControl tool={tool} locale={locale} name="org" />
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{name ? uiText(locale, '扫码后可直接保存到通讯录。', 'Scan to save the contact straight to the phone book.') : uiText(locale, '填写姓名后即可生成二维码。', 'Enter a name to generate the code.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
