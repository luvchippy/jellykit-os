'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function formatLabel(locale: string, format: string): string {
  const key = format === 'EAN13' ? 'EAN-13' : format === 'UPC' ? 'UPC-A' : format === 'CODE39' ? 'Code 39' : 'Code 128';
  return specText(locale, key);
}

/** Barcode Generator: live canvas preview on the left, content and symbology settings in the rail (T6). */
export default function BarcodeGeneratorPage({ locale }: PageProps) {
  const tool = useTool('barcode-generator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const format = String(tool.opts.format ?? 'CODE128');
  const img = tool.result?.images?.[0] ?? '';
  const errorText = tool.result?.tone === 'error' ? (tool.result?.text ?? '') : '';
  const label = formatLabel(locale, format);
  const width = Number(tool.opts.width ?? 2);
  const height = Number(tool.opts.height ?? 100);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={errorText ? 'error' : img ? 'ok' : undefined}>
        {tool.error ? tool.error : errorText ? errorText : img ? label + ' · ' + width + 'px · ' + height + 'px' : c.emptyResultBody}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={uiText(locale, '条码预览', 'Barcode preview')}
            meta={img ? label : undefined}
            tools={img ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            <div className="tk-frame-canvas">
              {img ? (
                <img className="tk-canvas" src={img} alt={label} style={{ width: 'min(640px, 100%)', borderRadius: 8 }} />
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
        <WsSection title={uiText(locale, '内容', 'Content')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '条码内容', 'Barcode content')}</span>
              <input
                className="ws-input"
                type="text"
                value={tool.text}
                placeholder="123456789012"
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="format" />
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="height" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!img} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">
            {uiText(locale, '条形码在浏览器中即时生成，支持 Code 128、EAN-13、UPC-A 和 Code 39。EAN-13 需要 12 或 13 位数字，UPC-A 需要 11 或 12 位数字。', 'Barcodes are generated instantly in your browser. Supports Code 128, EAN-13, UPC-A and Code 39. EAN-13 needs 12 or 13 digits; UPC-A needs 11 or 12.')}
          </p>
        </WsSection>
      </WsAside>
    </>
  );
}
