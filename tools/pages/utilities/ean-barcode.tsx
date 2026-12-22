'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function checkDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < first12.length; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

/** EAN-13 Barcode: retail barcode preview, input and check-digit helper in the rail (T6). */
export default function EanBarcodePage({ locale }: PageProps) {
  const tool = useTool('ean-barcode');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const digits = tool.text.replace(/\D/g, '');
  const img = tool.result?.images?.[0] ?? '';
  const errorText = tool.result?.tone === 'error' ? (tool.result?.text ?? '') : '';
  let checkInfo = '';
  let full = '';
  let checkOk = false;
  if (digits.length === 12) {
    const d = checkDigit(digits);
    full = digits + String(d);
    checkInfo = uiText(locale, '由前 12 位计算出的校验位：', 'Check digit from the first 12 digits: ') + d;
    checkOk = true;
  } else if (digits.length === 13) {
    const d = checkDigit(digits.slice(0, 12));
    full = digits;
    checkOk = digits[12] === String(d);
    checkInfo = checkOk
      ? uiText(locale, '校验位有效：', 'Valid check digit: ') + d
      : uiText(locale, '校验位无效，应为 ', 'Invalid check digit; expected ') + d;
  } else if (digits.length) {
    checkInfo = uiText(locale, 'EAN-13 需要 12 或 13 位数字。', 'EAN-13 needs 12 or 13 digits.');
  }
  const invalidCheck = digits.length === 13 && !checkOk;
  const tone = errorText || invalidCheck ? 'error' : img ? 'ok' : digits.length === 12 || checkOk ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tone}>
        {tool.error ? tool.error : errorText ? errorText : img ? uiText(locale, 'EAN-13 已生成', 'EAN-13 generated') + (full ? ' · ' + full : '') : (digits.length === 12 || checkOk) ? checkInfo : c.emptyResultBody}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={uiText(locale, 'EAN-13 预览', 'EAN-13 preview')}
            meta={full || undefined}
            tools={img ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            <div className="tk-frame-canvas">
              {img ? (
                <img className="tk-canvas" src={img} alt={uiText(locale, 'EAN-13 条形码', 'EAN-13 barcode')} style={{ width: 'min(520px, 100%)', borderRadius: 8 }} />
              ) : errorText ? (
                <div className="tk-empty-hint" style={{ color: 'var(--danger)' }}>{errorText}</div>
              ) : (
                <div className="tk-empty-hint">{c.emptyResultBody}</div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '条码内容', 'Barcode content')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '12 或 13 位数字', '12 or 13 digits')}</span>
              <input
                className="ws-input"
                type="text"
                inputMode="numeric"
                value={tool.text}
                placeholder="4006381333931"
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '校验位', 'Check digit')}>
          <p className="ws-aside-hint">
            {checkInfo || uiText(locale, '输入 12 或 13 位数字后自动计算校验位。', 'Enter 12 or 13 digits to compute the check digit.')}
          </p>
          {full ? (
            <p className="ws-aside-hint mono" style={{ marginTop: 8 }}>{uiText(locale, '完整条码', 'Full code') + ': ' + full}</p>
          ) : null}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!img} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">
            {uiText(locale, 'EAN-13 是零售商品常用的 13 位条形码，最后一位是校验位。', 'EAN-13 is the 13-digit retail barcode; its last digit is a check digit.')}
          </p>
        </WsSection>
      </WsAside>
    </>
  );
}
