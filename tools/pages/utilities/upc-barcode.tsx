'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** UPC-A Barcode: canvas-style preview with the digits input in the side rail (T6). */
export default function UpcBarcodePage({ locale }: PageProps) {
  const tool = useTool('upc-barcode');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const img = tool.result?.images?.[0] ?? '';
  const failed = tool.result?.tone === 'error';
  const message = tool.error || (failed ? out : '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={message ? 'error' : img ? 'ok' : undefined}>
        {message || (img ? uiText(locale, '已生成 UPC-A 条形码', 'UPC-A barcode ready') : c.emptyResultBody)}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title="UPC-A" meta={img ? 'PNG' : tool.busy ? c.running : undefined}>
            <div className="tk-frame-canvas" style={{ flex: 1 }}>
              {img ? (
                <img className="tk-canvas" src={img} alt="UPC-A" />
              ) : (
                <div className="tk-empty-hint">{message || c.emptyResultBody}</div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '数据', 'Data')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, 'UPC-A 数字', 'UPC-A digits')}</span>
              <input className="ws-input mono" inputMode="numeric" value={tool.text} placeholder="036000291452" onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '输入 11 或 12 位数字，缺少的校验位会自动补全。', 'Enter 11 or 12 digits; a missing check digit is added automatically.')}</small>
            </label>
          </div>
        </WsSection>
        <WsSection title={c.result}>
          {message ? (
            <p className="ws-aside-hint">{message}</p>
          ) : img ? (
            <p className="ws-aside-hint">{uiText(locale, '可直接扫码或打印，导出为 PNG。', 'Ready to scan or print; export as PNG.')}</p>
          ) : (
            <p className="ws-aside-hint">{c.emptyResultBody}</p>
          )}
        </WsSection>
      </WsAside>
    </>
  );
}
