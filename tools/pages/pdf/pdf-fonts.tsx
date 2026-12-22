'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';
import type { PDFDict as PdfDictType } from 'pdf-lib';

interface FontRow { key: string; name: string; subtype: string; encoding: string; embedded: boolean; toUnicode: boolean }

function nameOf(value: unknown): string {
  if (!value) return '';
  const obj = value as { decodeText?: () => string };
  if (typeof obj.decodeText === 'function') return obj.decodeText();
  return String(value).replace(/^\//, '');
}

/** PDF Font Inspector: scans font dictionaries to list base font, subtype, encoding and embedded status. */
export default function PdfFontsPage({ locale }: PageProps) {
  const tool = useTool('pdf-fonts');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [rows, setRows] = useState<FontRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!file) { setRows([]); setScanning(false); setScanError(''); return; }
    let cancelled = false;
    setScanning(true);
    setScanError('');
    (async () => {
      try {
        const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRef } = await import('pdf-lib');
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const ctx = doc.context;
        const found = new Map<string, FontRow>();
        const resolve = (value: unknown): unknown => (value instanceof PDFRef ? ctx.lookup(value) : value);
        const descriptorEmbedded = (fd: unknown): boolean => {
          if (!(fd instanceof PDFDict)) return false;
          return fd.has(PDFName.of('FontFile')) || fd.has(PDFName.of('FontFile2')) || fd.has(PDFName.of('FontFile3'));
        };
        const inspect = (dict: PdfDictType) => {
          const subtype = nameOf(dict.get(PDFName.of('Subtype'))) || 'Font';
          if (subtype.startsWith('CIDFont')) return;
          const type = nameOf(dict.get(PDFName.of('Type')));
          if (type && type !== 'Font') return;
          const base = nameOf(dict.get(PDFName.of('BaseFont'))) || nameOf(dict.get(PDFName.of('Name'))) || '(unnamed)';
          let embedded = subtype === 'Type3';
          const rawDesc = dict.get(PDFName.of('FontDescriptor'));
          if (descriptorEmbedded(rawDesc ? resolve(rawDesc) : undefined)) embedded = true;
          const rawKids = dict.get(PDFName.of('DescendantFonts'));
          const kids = rawKids ? resolve(rawKids) : undefined;
          if (kids instanceof PDFArray) {
            for (let i = 0; i < kids.size(); i++) {
              const kid = resolve(kids.get(i));
              if (kid instanceof PDFDict) {
                const rawKidDesc = kid.get(PDFName.of('FontDescriptor'));
                if (descriptorEmbedded(rawKidDesc ? resolve(rawKidDesc) : undefined)) embedded = true;
              }
            }
          }
          const rawEnc = dict.get(PDFName.of('Encoding'));
          const enc = rawEnc ? resolve(rawEnc) : undefined;
          let encoding = '';
          if (enc instanceof PDFName) encoding = enc.decodeText();
          else if (enc instanceof PDFDict) {
            const baseEnc = enc.get(PDFName.of('BaseEncoding'));
            encoding = baseEnc ? nameOf(resolve(baseEnc)) : 'Custom';
          } else encoding = subtype === 'Type0' ? 'Identity' : 'Standard';
          const key = `${base}|${subtype}|${encoding}|${embedded}`;
          if (!found.has(key)) {
            found.set(key, { key, name: base, subtype, encoding, embedded, toUnicode: dict.has(PDFName.of('ToUnicode')) });
          }
        };
        for (const [, obj] of ctx.enumerateIndirectObjects()) {
          if (obj instanceof PDFDict) inspect(obj);
        }
        for (const page of doc.getPages()) {
          const resources = page.node.Resources();
          if (!resources) continue;
          const fontDict = resources.lookupMaybe(PDFName.of('Font'), PDFDict);
          if (!fontDict) continue;
          for (const [, value] of fontDict.entries()) {
            const font = resolve(value);
            if (font instanceof PDFDict) inspect(font);
          }
        }
        const list = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
        if (!cancelled) setRows(list);
      } catch (e) {
        if (!cancelled) { setRows([]); setScanError(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (!cancelled) setScanning(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-fonts')!, locale);
  const error = tool.error || scanError;
  const busy = tool.busy || scanning;
  const embedded = rows.filter((r) => r.embedded).length;
  const copyList = async () => {
    const text = rows.map((r) => `${r.name}\t${r.subtype}\t${r.encoding}\t${r.embedded ? 'embedded' : 'not embedded'}${r.toUnicode ? '\tToUnicode' : ''}`).join('\n');
    if (await copyText(text)) { setCopied(true); window.setTimeout(() => setCopied(false), 1400); }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!rows.length} onClick={() => void copyList()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : rows.length ? (embedded === rows.length ? 'ok' : 'warn') : undefined}>
        {error ? error : busy ? c.running : rows.length ? `${rows.length} ${uiText(locale, '种字体', 'fonts')} · ${embedded} ${uiText(locale, '已嵌入', 'embedded')} · ${rows.length - embedded} ${uiText(locale, '未嵌入', 'not embedded')}` : c.dropHint}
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
            <WsPanel title={title} meta={rows.length ? `${rows.length} ${uiText(locale, '种字体', 'fonts')}` : busy ? c.running : undefined}>
              {rows.length ? (
                <div className="ws-drop-body">
                  <div className="ws-filelist">
                    {rows.map((r) => (
                      <div className="ws-file-row" key={r.key} style={{ alignItems: 'flex-start' }}>
                        <span className="ws-file-name" style={{ alignItems: 'flex-start', flexDirection: 'column' as const, gap: 3 }}>
                          <b className="mono" style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{r.name}</b>
                          <span className="hint">{r.subtype} · {r.encoding}{r.toUnicode ? ' · ToUnicode' : ''}</span>
                        </span>
                        <span className="ws-file-actions">
                          <span style={{ fontSize: 11, fontWeight: 800, color: r.embedded ? 'var(--success)' : '#b45309', whiteSpace: 'nowrap' }}>
                            {r.embedded ? uiText(locale, '已嵌入', 'Embedded') : uiText(locale, '未嵌入', 'Not embedded')}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                  {tool.result?.text && (
                    <details>
                      <summary className="ws-aside-hint">{uiText(locale, '引擎信息', 'Engine info')}</summary>
                      <pre className="tk-pre">{tool.result.text}</pre>
                    </details>
                  )}
                </div>
              ) : (
                <WsEmpty icon="type" title={busy ? c.running : uiText(locale, '没有检测到字体', 'No fonts detected')} body={uiText(locale, '扫描 PDF 中的字体字典后会在这里列出。', 'Font dictionaries found in the PDF are listed here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '统计', 'Summary')}>
          <ResultRow label={uiText(locale, '字体总数', 'Total fonts')} value={String(rows.length)} />
          <ResultRow label={uiText(locale, '已嵌入', 'Embedded')} value={String(embedded)} />
          <ResultRow label={uiText(locale, '未嵌入', 'Not embedded')} value={String(rows.length - embedded)} />
          <ResultRow label="ToUnicode" value={String(rows.filter((r) => r.toUnicode).length)} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!rows.length} onClick={() => void copyList()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : uiText(locale, '复制字体列表', 'Copy font list')}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '嵌入字体自带字形数据，换设备打开也能保持一致；未嵌入的字体（如 Helvetica 等标准字体）由阅读器替换显示。', 'Embedded fonts carry glyph data so they look the same on any device; non-embedded fonts (such as standard Helvetica) are substituted by the viewer.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '引擎信息', 'Engine info')}>
          <pre className="tk-pre" style={{ fontSize: 11 }}>{tool.result?.text || uiText(locale, '选择文件后显示文档摘要。', 'Pick a file to see the document summary.')}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}