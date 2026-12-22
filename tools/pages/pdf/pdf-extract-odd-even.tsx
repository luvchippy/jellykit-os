'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

export default function PdfExtractOddEvenPage({ locale }: PageProps) {
  const tool = useTool('pdf-extract-odd-even');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  const mode = String(tool.opts.mode ?? 'odd');

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-extract-odd-even')!, locale);
  const modeLabel = mode === 'even' ? specText(locale, 'Even pages') : specText(locale, 'Odd pages');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={c.input}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined} tools={outFile ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}>
              {outPreview ? (
                <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={tool.error || c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Mode')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="mode" />
          </div>
          <p className="ws-aside-hint">{uiText(locale, '当前选择：', 'Selected: ')}{modeLabel}{uiText(locale, '。适合拆分双面扫描件。', '. Useful for duplex scans.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-extract-odd-even</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>PDF</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
