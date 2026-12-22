'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOut { name: string; blob: Blob }

/** Flatten PDF Form: fills + flattens AcroForm fields with pdf-lib so values become fixed page content. */
export default function PdfFlattenPage({ locale }: PageProps) {
  const tool = useTool('pdf-flatten', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [out, setOut] = useState<LocalOut | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const [pages, setPages] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  useEffect(() => {
    if (!file) { setOut(null); setFields([]); setPages(0); setBusy(false); setError(''); setWarning(''); return; }
    let cancelled = false;
    setOut(null);
    setBusy(true);
    setError('');
    setWarning('');
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const form = doc.getForm();
        let names: string[] = [];
        try { names = form.getFields().map((entry) => entry.getName()); } catch { names = []; }
        let note = '';
        if (names.length) {
          try { form.flatten(); } catch (e) { note = e instanceof Error ? e.message : String(e); }
        }
        const bytes = await doc.save();
        if (!cancelled) {
          setFields(names);
          setPages(doc.getPageCount());
          setWarning(note);
          setOut({ name: file.name.replace(/\.pdf$/i, '') + '-flattened.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
        }
      } catch (e) {
        if (!cancelled) { setOut(null); setError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-flatten')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? (fields.length ? 'ok' : 'warn') : undefined}>
        {error ? error : busy ? c.running : out ? fields.length ? `${fields.length} ${uiText(locale, '个表单字段已扁平化', 'form fields flattened')} · ${pages} ${uiText(locale, '页', 'pages')}` : uiText(locale, '没有可扁平化的表单字段，已重新保存 PDF', 'No form fields to flatten — PDF re-saved') : c.dropHint}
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
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {preview ? (
                <div className="ws-drop-body">
                  <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '扁平化字段', 'Fields flattened')} value={String(fields.length)} />
                    <ResultRow label={uiText(locale, '页数', 'Pages')} value={String(pages)} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out!.blob.size)} />
                  </div>
                  {warning && <p className="ws-aside-hint" style={{ color: '#b45309' }}>{warning}</p>}
                </div>
              ) : (
                <WsEmpty icon="layers" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '表单字段', 'Form fields')}>
          {fields.length ? (
            <div className="ws-filelist">
              {fields.slice(0, 40).map((name) => (
                <div className="ws-file-row" key={name} style={{ padding: '5px 8px' }}><span className="ws-file-name mono" style={{ fontSize: 11.5 }}>{name}</span></div>
              ))}
              {fields.length > 40 && <p className="ws-aside-hint">+{fields.length - 40} {uiText(locale, '个', 'more')}</p>}
            </div>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, '当前 PDF 不含可填写的 AcroForm 字段；仍然会保存一份扁平化副本。', 'This PDF has no fillable AcroForm fields; a flattened copy is still saved.')}</p>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => { if (file) tool.setFiles([new File([file], file.name, { type: file.type })]);; }}>
            <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '重新扁平化', 'Flatten again')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '把已填写的表单字段绘制成普通页面内容并移除可编辑字段，别人无法再修改输入内容。', 'Draws filled form values as regular page content and removes editable fields so the input can no longer be changed.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}