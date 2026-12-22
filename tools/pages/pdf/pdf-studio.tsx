'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOutput { id: number; name: string; blob: Blob; }
type EditKind = 'rotate' | 'watermark' | 'numbers' | 'sign';

/** PDF Studio: source preview, n-up engine output, plus local rotate / watermark / page-number / sign edits. */
export default function PdfStudioPage({ locale }: PageProps) {
  const tool = useTool('pdf-studio');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const engineOut = tool.result?.files?.[0];
  const [outputs, setOutputs] = useState<LocalOutput[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [editBusy, setEditBusy] = useState('');
  const [editError, setEditError] = useState('');
  const idRef = useRef(0);

  useEffect(() => {
    setOutputs([]);
    setSelectedId(null);
    setEditError('');
    setEditBusy('');
  }, [file]);

  const allOutputs = useMemo(() => {
    const list: { id: number; name: string; blob: Blob }[] = outputs.map((o) => ({ ...o }));
    if (engineOut) list.push({ id: -1, name: engineOut.name, blob: engineOut.blob });
    return list;
  }, [outputs, engineOut]);
  const selected = allOutputs.find((o) => o.id === selectedId) ?? allOutputs[allOutputs.length - 1];
  const selectedFile = useMemo(() => (selected ? new File([selected.blob], selected.name, { type: 'application/pdf' }) : null), [selected]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-studio')!, locale);

  const pushOutput = (name: string, blob: Blob) => {
    const id = ++idRef.current;
    setOutputs((prev) => [...prev, { id, name, blob }]);
    setSelectedId(id);
  };

  const runEdit = async (kind: EditKind) => {
    if (!file) return;
    setEditBusy(kind);
    setEditError('');
    try {
      const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { ignoreEncryption: true });
      const pages = doc.getPages();
      if (kind === 'rotate') {
        pages.forEach((page) => page.setRotation(degrees((page.getRotation().angle + 90) % 360)));
      }
      if (kind === 'watermark' || kind === 'sign') {
        const text = editText.trim() || (kind === 'sign' ? 'Signed' : 'CONFIDENTIAL');
        const font = await doc.embedFont(kind === 'sign' ? StandardFonts.HelveticaOblique : StandardFonts.HelveticaBold);
        pages.forEach((page) => {
          const { width, height } = page.getSize();
          if (kind === 'sign') {
            const size = Math.min(26, width * 0.045);
            page.drawText(text, { x: width - 42 - font.widthOfTextAtSize(text, size), y: 38, size, font, color: rgb(0.12, 0.15, 0.5), opacity: 0.9 });
          } else {
            const size = Math.min(width, height) * 0.12;
            page.drawText(text, { x: width * 0.12, y: height * 0.42, size, font, color: rgb(0.2, 0.33, 0.96), opacity: 0.18, rotate: degrees(35) });
          }
        });
      }
      if (kind === 'numbers') {
        const font = await doc.embedFont(StandardFonts.Helvetica);
        pages.forEach((page, i) => {
          const { width } = page.getSize();
          const label = String(i + 1);
          page.drawText(label, { x: width / 2 - font.widthOfTextAtSize(label, 10) / 2, y: 18, size: 10, font, color: rgb(0.25, 0.25, 0.25) });
        });
      }
      const bytes = await doc.save();
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      const name = kind === 'rotate' ? 'rotated.pdf' : kind === 'watermark' ? 'watermarked.pdf' : kind === 'numbers' ? 'numbered.pdf' : 'signed.pdf';
      pushOutput(name, blob);
    } catch (e) {
      setEditError(e instanceof Error ? e.message : String(e));
    } finally {
      setEditBusy('');
    }
  };

  const editButtons: [EditKind, string][] = [
    ['rotate', uiText(locale, '旋转 90°', 'Rotate 90°')],
    ['watermark', uiText(locale, '添加水印', 'Add watermark')],
    ['numbers', uiText(locale, '添加页码', 'Add page numbers')],
    ['sign', uiText(locale, '文字签名', 'Text signature')],
  ];
  const tone = tool.error || editError ? 'error' : selected ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!selected} onClick={() => { if (selected) downloadBlob(selected.blob, selected.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>
        {tool.error ? tool.error : editError ? editError : editBusy ? c.running : selected ? `${allOutputs.length} ${uiText(locale, '个输出', 'outputs')} · ${selected.name} · ${formatBytes(selected.blob.size)}` : file ? c.emptyResultBody : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '源文件', 'Source PDF')}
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
              {file && (
                <>
                  <div className="ws-file-row">
                    <span className="ws-file-name"><Icon name="file-text" size={14} />{file.name}</span>
                    <span className="ws-file-actions"><span className="hint">{formatBytes(file.size)}</span></span>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={file} /></div>
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={uiText(locale, '输出', 'Output')}
              meta={selected ? `${allOutputs.length} ${uiText(locale, '个输出', 'outputs')}` : tool.busy ? c.running : undefined}
              tools={selected ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(selected.blob, selected.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              <div className="ws-drop-body">
                {selectedFile ? (
                  <div className="ws-pdf-preview"><PdfPreview file={selectedFile} /></div>
                ) : (
                  <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
                )}
                {allOutputs.length > 0 && (
                  <div className="ws-filelist">
                    {allOutputs.map((o, i) => (
                      <div className="ws-file-row" key={o.id + '-' + o.name + i} style={selected && selected.id === o.id && selected.name === o.name ? { borderColor: 'var(--accent)' } : undefined}>
                        <span className="ws-file-name" style={{ cursor: 'pointer' }} onClick={() => setSelectedId(o.id)}><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{o.name}</span>
                        <span className="ws-file-actions">
                          <span className="hint">{formatBytes(o.blob.size)}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => setSelectedId(o.id)}>{uiText(locale, '查看', 'View')}</button>
                          <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(o.blob, o.name)}>{c.download}</button>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '排版', 'Layout')}>
          <FieldControl tool={tool} locale={locale} name="perPage" hint={uiText(locale, '多页合一结果会自动出现在输出列表里（n-up.pdf）。', 'The n-up result appears in the output list automatically (n-up.pdf).')} />
        </WsSection>
        <WsSection title={uiText(locale, '快速编辑', 'Quick edits')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Text')}</span>
              <input className="ws-input" type="text" value={editText} onChange={(e) => setEditText(e.target.value)} placeholder={uiText(locale, '水印 / 签名文字', 'Watermark / signature text')} />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {editButtons.map(([kind, label]) => (
                <button key={kind} type="button" className="ws-mini-btn" disabled={!file || editBusy !== ''} onClick={() => void runEdit(kind)}>
                  {editBusy === kind ? c.running : label}
                </button>
              ))}
            </div>
            {editError && <p className="ws-aside-hint" style={{ color: 'var(--danger)' }}>{editError}</p>}
            <p className="ws-aside-hint">{uiText(locale, '快速编辑直接作用于源文件，结果会追加到输出列表；文字使用 PDF 内置字体，仅支持拉丁字符。', 'Quick edits act on the source file and append to the output list; text uses a built-in PDF font, so Latin characters only.')}</p>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!selected} onClick={() => { if (selected) downloadBlob(selected.blob, selected.name); }}>
            <Icon name="download" size={14} />{uiText(locale, '下载当前输出', 'Download current output')}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
