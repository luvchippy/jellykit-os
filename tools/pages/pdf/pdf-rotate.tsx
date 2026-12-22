'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ANGLES = ['90', '180', '270', '-90'];

/** Rotate Pages: PDF preview on both sides, angle presets and page range in the rail. */
export default function PdfRotatePage({ locale }: PageProps) {
  const tool = useTool('pdf-rotate');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const out = tool.result?.files?.[0];
  const outFile = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-rotate')!, locale);
  const angle = String(tool.opts.angle ?? '90');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${formatBytes(outFile.size)} · ${angle}°` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={outFile ? formatBytes(outFile.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outFile ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{uiText(locale, '旋转完成', 'Rotation applied')}</strong><p>{angle}° · {formatBytes(outFile.size)}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={outFile} /></div>
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Angle')}>
          <div className="ws-seg ws-seg--wrap" role="radiogroup" aria-label={specText(locale, 'Angle')}>
            {ANGLES.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={angle === a} className="ws-seg-btn" data-on={angle === a} onClick={() => tool.setOpt('angle', a)}>{a}°</button>
            ))}
          </div>
          <p className="ws-aside-hint">{uiText(locale, '点击角度立即重新生成；正数顺时针，负数逆时针。', 'Pick an angle to regenerate instantly; positive turns clockwise, negative counter-clockwise.')}</p>
        </WsSection>
        <WsSection title={specText(locale, 'Pages')}>
          <FieldControl tool={tool} locale={locale} name="pages" hint={uiText(locale, '留空旋转全部页面，如 1,3-5', 'Leave empty to rotate every page, e.g. 1,3-5')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
