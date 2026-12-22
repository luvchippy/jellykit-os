'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface MetaForm { title: string; author: string; subject: string; keywords: string; creator: string }
interface DocInfo { pages: number; producer: string; created: string; modified: string }
interface LocalOut { name: string; blob: Blob }

const EMPTY_FORM: MetaForm = { title: '', author: '', subject: '', keywords: '', creator: '' };

/** PDF Metadata: view the engine info, edit title/author/subject/keywords, then save a new PDF. */
export default function PdfInspectorPage({ locale }: PageProps) {
  const tool = useTool('pdf-inspector');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [form, setForm] = useState<MetaForm>(EMPTY_FORM);
  const [original, setOriginal] = useState<MetaForm>(EMPTY_FORM);
  const [info, setInfo] = useState<DocInfo | null>(null);
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setForm(EMPTY_FORM); setOriginal(EMPTY_FORM); setInfo(null); setOut(null); setError(''); return; }
    let cancelled = false;
    setOut(null);
    setError('');
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        if (cancelled) return;
        const next: MetaForm = {
          title: doc.getTitle() ?? '',
          author: doc.getAuthor() ?? '',
          subject: doc.getSubject() ?? '',
          keywords: doc.getKeywords() ?? '',
          creator: doc.getCreator() ?? '',
        };
        setForm(next);
        setOriginal(next);
        const created = doc.getCreationDate();
        const modified = doc.getModificationDate();
        setInfo({
          pages: doc.getPageCount(),
          producer: doc.getProducer() ?? '',
          created: created ? created.toISOString().slice(0, 16).replace('T', ' ') : '',
          modified: modified ? modified.toISOString().slice(0, 16).replace('T', ' ') : '',
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const apply = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      doc.setTitle(form.title);
      doc.setAuthor(form.author);
      doc.setSubject(form.subject);
      doc.setKeywords(form.keywords.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean));
      doc.setCreator(form.creator);
      const bytes = await doc.save();
      setOut({ name: file.name.replace(/\.pdf$/i, '') + '-metadata.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
    } catch (e) {
      setOut(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-inspector')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const setField = (key: keyof MetaForm, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const engineRows = (tool.result?.text ?? '').split('\n').filter((line) => line.trim()).map((line) => {
    const i = line.indexOf(': ');
    return i >= 0 ? ([line.slice(0, i), line.slice(i + 2)] as [string, string]) : ([line, ''] as [string, string]);
  });
  const engineLabel = (key: string) => {
    if (key === 'file') return uiText(locale, '文件', 'File');
    if (key === 'size') return specText(locale, 'Size');
    if (key === 'pages') return specText(locale, 'Pages');
    if (key === 'first page sizes') return uiText(locale, '首页尺寸', 'First page sizes');
    if (key === 'title') return specText(locale, 'Title');
    if (key === 'author') return specText(locale, 'Author');
    if (key === 'producer') return uiText(locale, '生成软件', 'Producer');
    return key;
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : tool.busy || busy ? c.running : out ? `${out.name} · ${formatBytes(out.blob.size)}` : c.dropHint}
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
            <WsPanel title={title} meta={out ? formatBytes(out.blob.size) : uiText(locale, '查看并编辑', 'View & edit')}>
              <div className="ws-drop-body">
                {engineRows.length > 0 && (
                  <div style={{ display: 'grid', gap: 2 }}>
                    {engineRows.map(([key, value], i) => <ResultRow key={key + i} label={engineLabel(key)} value={value || '—'} />)}
                  </div>
                )}
                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'Title')}</span>
                    <input className="ws-input" type="text" value={form.title} onChange={(e) => setField('title', e.target.value)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'Author')}</span>
                    <input className="ws-input" type="text" value={form.author} onChange={(e) => setField('author', e.target.value)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{uiText(locale, '主题', 'Subject')}</span>
                    <input className="ws-input" type="text" value={form.subject} onChange={(e) => setField('subject', e.target.value)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{uiText(locale, '关键词（逗号分隔）', 'Keywords (comma separated)')}</span>
                    <input className="ws-input" type="text" value={form.keywords} onChange={(e) => setField('keywords', e.target.value)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{uiText(locale, '创建程序', 'Creator')}</span>
                    <input className="ws-input" type="text" value={form.creator} onChange={(e) => setField('creator', e.target.value)} />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void apply()}>
                    <Icon name="check" size={14} />{busy ? c.running : uiText(locale, '保存修改', 'Save changes')}
                  </button>
                  <button className="btn" type="button" disabled={busy} onClick={() => { setForm(original); setOut(null); setError(''); }}>
                    <Icon name="back" size={14} />{uiText(locale, '还原', 'Revert')}
                  </button>
                </div>
                {preview && (
                  <div className="ws-pdf-preview">
                    <PdfPreview file={preview} />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
                      <span className="hint">{out?.name} · {formatBytes(out?.blob.size ?? 0)}</span>
                      <button className="btn btn-primary" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                    </div>
                  </div>
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文档信息', 'Document info')}>
          <ResultRow label={specText(locale, 'Pages')} value={String(info?.pages ?? '—')} />
          <ResultRow label={uiText(locale, '生成软件', 'Producer')} value={info?.producer || '—'} />
          <ResultRow label={uiText(locale, '创建时间', 'Created')} value={info?.created || '—'} />
          <ResultRow label={uiText(locale, '修改时间', 'Modified')} value={info?.modified || '—'} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void apply()}>
            <Icon name="check" size={14} />{busy ? c.running : uiText(locale, '保存修改', 'Save changes')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '修改会写入一个新的 PDF 副本，原文件不会被覆盖。', 'Changes are written into a new PDF copy; the original file is never overwritten.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}