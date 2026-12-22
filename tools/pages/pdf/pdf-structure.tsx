'use client';

import { useEffect, useState } from 'react';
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
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface StructureInfo {
  version: string;
  encrypted: boolean;
  linearized: boolean;
  tagged: boolean;
  outlines: boolean;
  forms: boolean;
  attachments: boolean;
  javascript: boolean;
  objStm: boolean;
  xrefStream: boolean;
  xmp: boolean;
  fonts: number;
  images: number;
  annotations: number;
  colorSpaces: string[];
}

function Row({ label, value, flag }: { label: string; value: string; flag?: 'yes' | 'no' | 'warn' }) {
  const color = flag === 'yes' ? 'var(--accent)' : flag === 'warn' ? 'var(--warning, #d97706)' : flag === 'no' ? 'var(--ink-3)' : undefined;
  return (
    <div className="tk-result-row"><span>{label}</span><strong style={color ? { color } : undefined}>{value}</strong></div>
  );
}

const yes = (locale: Parameters<typeof uiText>[0], value: boolean) => (value ? uiText(locale, '是', 'Yes') : uiText(locale, '否', 'No'));

/** PDF Structure Inspector: raw-byte structure checks beside the engine's info report. */
export default function PdfStructurePage({ locale }: PageProps) {
  const tool = useTool('pdf-structure');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [info, setInfo] = useState<StructureInfo | null>(null);
  const report = tool.result?.text ?? '';

  useEffect(() => {
    if (!file) { setInfo(null); return; }
    let alive = true;
    file.arrayBuffer().then((buf) => {
      if (!alive) return;
      const text = new TextDecoder('latin1').decode(buf);
      const header = /%PDF-(\d\.\d)/.exec(text.slice(0, 1024));
      const count = (re: RegExp) => (text.match(re) ?? []).length;
      const colorSpaces = ['DeviceRGB', 'DeviceCMYK', 'DeviceGray', 'ICCBased', 'Indexed', 'Separation', 'DeviceN']
        .filter((name) => new RegExp('/' + name + '\\b').test(text));
      setInfo({
        version: header?.[1] ?? '—',
        encrypted: /\/Encrypt\b/.test(text),
        linearized: /\/Linearized\b/.test(text),
        tagged: /\/StructTreeRoot\b/.test(text),
        outlines: /\/Outlines\b/.test(text),
        forms: /\/AcroForm\b/.test(text),
        attachments: /\/EmbeddedFile\b/.test(text),
        javascript: /\/(JavaScript|JS)\b/.test(text),
        objStm: /\/Type\s*\/ObjStm\b/.test(text),
        xrefStream: /\/Type\s*\/XRef\b/.test(text),
        xmp: /xmpmeta/.test(text),
        fonts: count(/\/Type\s*\/Font\b/g),
        images: count(/\/Subtype\s*\/Image\b/g),
        annotations: count(/\/Type\s*\/Annot\b/g),
        colorSpaces,
      });
    }).catch(() => { if (alive) setInfo(null); });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-structure')!, locale);
  const pages = /pages:\s*(\d+)/.exec(report)?.[1] ?? '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : info ? 'ok' : undefined}>
        {tool.error ? tool.error : info ? `PDF ${info.version} · ${pages} ${specText(locale, 'Pages')} · ${info.fonts} ${uiText(locale, '个字体', 'fonts')} · ${info.annotations} ${uiText(locale, '条批注', 'annotations')}` : c.dropHint}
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
              meta={info ? `PDF ${info.version}` : tool.busy ? c.running : undefined}
            >
              <div className="ws-drop-body">
                {info ? (
                  <>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '版本', 'Version')}</span><strong>PDF {info.version}</strong><small>{uiText(locale, '来自文件头', 'from file header')}</small></div>
                      <div className="tk-result-tile"><span>{specText(locale, 'Pages')}</span><strong>{pages}</strong><small>{uiText(locale, '页数', 'pages')}</small></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '字体对象', 'Font objects')}</span><strong>{info.fonts}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '图片对象', 'Image objects')}</span><strong>{info.images}</strong></div>
                    </div>
                    <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                      <Row label={uiText(locale, '加密', 'Encrypted')} value={yes(locale, info.encrypted)} flag={info.encrypted ? 'warn' : 'no'} />
                      <Row label={uiText(locale, '快速网页浏览（线性化）', 'Fast web view (linearized)')} value={yes(locale, info.linearized)} flag={info.linearized ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '带标签（无障碍）', 'Tagged (accessible)')} value={yes(locale, info.tagged)} flag={info.tagged ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '书签大纲', 'Outlines')} value={yes(locale, info.outlines)} flag={info.outlines ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '表单字段', 'AcroForm fields')} value={yes(locale, info.forms)} flag={info.forms ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '嵌入附件', 'Embedded attachments')} value={yes(locale, info.attachments)} flag={info.attachments ? 'yes' : 'no'} />
                      <Row label={uiText(locale, 'JavaScript', 'JavaScript')} value={yes(locale, info.javascript)} flag={info.javascript ? 'warn' : 'no'} />
                      <Row label={uiText(locale, '对象流', 'Object streams')} value={yes(locale, info.objStm)} flag={info.objStm ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '交叉引用流', 'Cross-reference stream')} value={yes(locale, info.xrefStream)} flag={info.xrefStream ? 'yes' : 'no'} />
                      <Row label={uiText(locale, 'XMP 元数据', 'XMP metadata')} value={yes(locale, info.xmp)} flag={info.xmp ? 'yes' : 'no'} />
                      <Row label={uiText(locale, '批注', 'Annotations')} value={String(info.annotations)} />
                      <Row label={uiText(locale, '色彩空间', 'Colour spaces')} value={info.colorSpaces.length ? info.colorSpaces.join(', ') : uiText(locale, '未检测到', 'None detected')} />
                    </div>
                  </>
                ) : (
                  <WsEmpty icon="database" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
                )}
                {report && (
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                    <div className="label" style={{ padding: '10px 14px', borderBottom: '1px solid var(--edge)' }}>{uiText(locale, '引擎信息', 'Engine info')}</div>
                    <pre className="tk-pre">{report}</pre>
                  </div>
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '检查摘要', 'Check summary')}>
          {info ? (
            <div className="ws-fields">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '标签', 'Tagged')}</span><strong>{yes(locale, info.tagged)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '加密', 'Encrypted')}</span><strong>{yes(locale, info.encrypted)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '附件', 'Attachments')}</span><strong>{yes(locale, info.attachments)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{uiText(locale, '批注', 'Annotations')}</span><strong>{info.annotations}</strong></div>
            </div>
          ) : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!report} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.export}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '结构标记通过读取原始字节中的 PDF 字典判断；使用对象流的文件可能少计部分条目。', 'Structure flags are detected from PDF dictionaries in the raw bytes; files using object streams may undercount some entries.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
