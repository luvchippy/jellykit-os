'use client';

import { useMemo, useRef, useState } from 'react';
import * as yaml from 'js-yaml';
import { copyText, downloadBlob } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: { editor: '编辑器', open: '打开', sample: '示例', clear: '清空', details: '详情', document: '文档', formatting: '格式化', indentation: '缩进', two: '2 空格', four: '4 空格', tab: 'Tab', sort: '按键名排序', lines: 'JSON Lines（每行一个值）', beautify: '美化', minify: '压缩', noDoc: '还没有文档。', size: '大小', depth: '深度', keys: '键', objects: '对象', arrays: '数组', values: '值', placeholder: '粘贴 JSON，或把 .json 文件拖进来…', valid: 'JSON 有效', invalid: 'JSON 无效', tree: '树形', table: '表格', schema: 'Schema', yaml: 'YAML', csv: 'CSV', raw: 'Raw', noRows: '没有可展示的表格行。', bytes: '字节', copy: '复制', export: '导出', statusEmpty: '粘贴、输入或打开 JSON', statusValid: 'JSON 有效', statusInvalid: 'JSON 无效' },
  en: { editor: 'Editor', open: 'Open', sample: 'Sample', clear: 'Clear', details: 'Details', document: 'Document', formatting: 'Formatting', indentation: 'Indentation', two: '2 spaces', four: '4 spaces', tab: 'Tab', sort: 'Sort keys alphabetically', lines: 'JSON Lines (one value per line)', beautify: 'Beautify', minify: 'Minify', noDoc: 'No document yet.', size: 'Size', depth: 'Depth', keys: 'Keys', objects: 'Objects', arrays: 'Arrays', values: 'Values', placeholder: 'Paste JSON, drop a .json file, or open one…', valid: 'Valid JSON', invalid: 'Invalid JSON', tree: 'Tree', table: 'Table', schema: 'Schema', yaml: 'YAML', csv: 'CSV', raw: 'Raw', noRows: 'No tabular rows to show.', bytes: 'bytes', copy: 'Copy', export: 'Export', statusEmpty: 'Paste, type or open JSON', statusValid: 'Valid JSON', statusInvalid: 'Invalid JSON' },
  ja: { editor: 'エディター', open: '開く', sample: 'サンプル', clear: 'クリア', details: '詳細', document: 'ドキュメント', formatting: '整形', indentation: 'インデント', two: '2 スペース', four: '4 スペース', tab: 'タブ', sort: 'キーをアルファベット順に並べる', lines: 'JSON Lines（1 行に 1 値）', beautify: '整形', minify: '圧縮', noDoc: 'ドキュメントはまだありません。', size: 'サイズ', depth: '深さ', keys: 'キー', objects: 'オブジェクト', arrays: '配列', values: '値', placeholder: 'JSON を貼り付けるか、.json ファイルを開いてください…', valid: '有効な JSON', invalid: '無効な JSON', tree: 'ツリー', table: '表', schema: 'スキーマ', yaml: 'YAML', csv: 'CSV', raw: 'Raw', noRows: '表示できる表の行がありません。', bytes: 'バイト', copy: 'コピー', export: 'エクスポート', statusEmpty: 'JSON を貼り付け、入力、または開く', statusValid: '有効な JSON', statusInvalid: '無効な JSON' },
  ko: { editor: '편집기', open: '열기', sample: '예시', clear: '지우기', details: '세부 정보', document: '문서', formatting: '서식', indentation: '들여쓰기', two: '2칸', four: '4칸', tab: '탭', sort: '키 이름순 정렬', lines: 'JSON Lines(한 줄에 값 하나)', beautify: '정리', minify: '압축', noDoc: '아직 문서가 없습니다.', size: '크기', depth: '깊이', keys: '키', objects: '객체', arrays: '배열', values: '값', placeholder: 'JSON을 붙여넣거나 .json 파일을 여세요…', valid: '유효한 JSON', invalid: '잘못된 JSON', tree: '트리', table: '표', schema: '스키마', yaml: 'YAML', csv: 'CSV', raw: 'Raw', noRows: '표시할 표 행이 없습니다.', bytes: '바이트', copy: '복사', export: '내보내기', statusEmpty: 'JSON을 붙여넣거나 입력하거나 여세요', statusValid: '유효한 JSON', statusInvalid: '잘못된 JSON' },
  ru: { editor: 'Редактор', open: 'Открыть', sample: 'Пример', clear: 'Очистить', details: 'Детали', document: 'Документ', formatting: 'Форматирование', indentation: 'Отступ', two: '2 пробела', four: '4 пробела', tab: 'Таб', sort: 'Сортировать ключи по алфавиту', lines: 'JSON Lines (по одному значению в строке)', beautify: 'Форматировать', minify: 'Сжать', noDoc: 'Документа пока нет.', size: 'Размер', depth: 'Глубина', keys: 'Ключи', objects: 'Объекты', arrays: 'Массивы', values: 'Значения', placeholder: 'Вставьте JSON или откройте файл .json…', valid: 'Корректный JSON', invalid: 'Некорректный JSON', tree: 'Дерево', table: 'Таблица', schema: 'Схема', yaml: 'YAML', csv: 'CSV', raw: 'Raw', noRows: 'Нет строк для таблицы.', bytes: 'байт', copy: 'Копировать', export: 'Экспорт', statusEmpty: 'Вставьте, введите или откройте JSON', statusValid: 'Корректный JSON', statusInvalid: 'Некорректный JSON' },
};

const SAMPLE = '{"hello":"world","tools":550,"local":true}';

function sortDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) out[key] = sortDeep((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
}

function analyze(value: unknown) {
  let keys = 0, objects = 0, arrays = 0, values = 0, maxDepth = 0;
  const walk = (node: unknown, depth: number) => {
    maxDepth = Math.max(maxDepth, depth);
    if (Array.isArray(node)) { arrays++; node.forEach((item) => walk(item, depth + 1)); }
    else if (node && typeof node === 'object') { objects++; const ks = Object.keys(node as Record<string, unknown>); keys += ks.length; ks.forEach((k) => walk((node as Record<string, unknown>)[k], depth + 1)); }
    else values++;
  };
  walk(value, 0);
  return { keys, objects, arrays, values, depth: maxDepth };
}

function schemaOf(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) return { type: 'array', items: value.length ? schemaOf(value[0]) : {} };
  if (value && typeof value === 'object') {
    const properties: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) properties[k] = schemaOf(v);
    return { type: 'object', properties };
  }
  if (value === null) return { type: 'null' };
  return { type: typeof value };
}

function csvOf(rows: Record<string, unknown>[]): string {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const esc = (v: unknown) => { const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

function JsonTree({ value, name, depth = 0 }: { value: unknown; name?: string; depth?: number }) {
  if (Array.isArray(value)) {
    return (
      <details className="jt-node" open={depth < 2}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">Array({value.length})</span></summary>
        <div className="jt-children">{value.map((item, i) => <JsonTree key={i} value={item} name={String(i)} depth={depth + 1} />)}</div>
      </details>
    );
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return (
      <details className="jt-node" open={depth < 2}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">{'{…}'} · {entries.length}</span></summary>
        <div className="jt-children">{entries.map(([k, v]) => <JsonTree key={k} value={v} name={k} depth={depth + 1} />)}</div>
      </details>
    );
  }
  return <div className="jt-leaf"><span className="jt-key">{name ?? 'value'}</span><span className="jt-val">{JSON.stringify(value)}</span></div>;
}

export function JsonFormatter({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const t = COPY[locale] ?? COPY.en;
  const [input, setInput] = useState(SAMPLE);
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [jsonLines, setJsonLines] = useState(false);
  const [tab, setTab] = useState<'raw' | 'tree' | 'table' | 'schema' | 'yaml' | 'csv'>('raw');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => {
    if (!input.trim()) return { ok: true as const, empty: true, value: null };
    try { return { ok: true as const, empty: false, value: JSON.parse(input) }; }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) }; }
  }, [input]);

  const valid = parsed.ok && !parsed.empty;
  const indentValue = indent === 'tab' ? '\t' : Number(indent);
  const formatted = useMemo(() => {
    if (!valid) return '';
    const value = sortKeys ? sortDeep(parsed.value) : parsed.value;
    if (jsonLines && Array.isArray(value)) return value.map((v) => JSON.stringify(v)).join('\n');
    return JSON.stringify(value, null, indentValue);
  }, [valid, parsed, sortKeys, jsonLines, indentValue]);
  const stats = useMemo(() => valid ? analyze(parsed.value) : null, [valid, parsed]);
  const bytes = new TextEncoder().encode(input).length;

  const copy = async () => {
    if (!formatted) return;
    await copyText(formatted);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  const exportJson = () => {
    if (formatted) downloadBlob(new Blob([formatted], { type: 'application/json' }), 'data.json');
  };
  const beautify = () => { if (formatted) setInput(formatted); };
  const minify = () => { if (valid) setInput(JSON.stringify(parsed.value)); };
  const tableRows = useMemo(() => {
    if (!valid) return null;
    const value = parsed.value;
    if (Array.isArray(value) && value.every((v) => v && typeof v === 'object' && !Array.isArray(v))) return value as Record<string, unknown>[];
    if (value && typeof value === 'object' && !Array.isArray(value)) return [value as Record<string, unknown>];
    return null;
  }, [valid, parsed]);
  const columns = tableRows ? [...new Set(tableRows.flatMap((r) => Object.keys(r)))] : [];
  const yamlText = useMemo(() => { if (!valid) return ''; try { return yaml.dump(sortKeys ? sortDeep(parsed.value) : parsed.value); } catch { return ''; } }, [valid, parsed, sortKeys]);
  const schemaText = useMemo(() => valid ? JSON.stringify(schemaOf(parsed.value), null, 2) : '', [valid, parsed]);
  const csvText = tableRows ? csvOf(tableRows) : '';
  const tabs: [typeof tab, string][] = [['raw', t.raw], ['tree', t.tree], ['table', t.table], ['schema', t.schema], ['yaml', t.yaml], ['csv', t.csv]];

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" disabled={!valid} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : t.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!valid} onClick={exportJson}><Icon name="download" size={14} />{t.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={!parsed.ok ? 'error' : valid ? 'ok' : undefined} aria-hidden />
        {!parsed.ok ? `${t.statusInvalid} · ${parsed.error}` : valid ? `${t.statusValid} · ${bytes} ${t.bytes}` : t.statusEmpty}
      </WorkspaceStatus>
      <input ref={fileRef} type="file" accept=".json,.jsonl,.ndjson,.geojson,application/json,text/plain" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setInput(await f.text()); e.target.value = ''; }} />

      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={t.editor}
            tools={
              <>
                <button className="ws-mini-btn" type="button" onClick={() => fileRef.current?.click()}><Icon name="folder" size={13} />{t.open}</button>
                <button className="ws-mini-btn" type="button" onClick={() => setInput(SAMPLE)}>{t.sample}</button>
                {input && <button className="ws-icon-btn" type="button" title={t.clear} aria-label={t.clear} onClick={() => setInput('')}><Icon name="close" size={15} /></button>}
              </>
            }
          >
            <div className="json-tabs" role="tablist">
              {tabs.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className="json-tab" data-active={tab === key} onClick={() => setTab(key)}>{label}</button>)}
            </div>
            <div className="json-body">
              {tab === 'raw' && <CodeEditor value={input} onChange={setInput} language="json" placeholder={t.placeholder} ariaLabel="JSON input" className="ws-code-editor" />}
              {tab === 'tree' && (valid ? <div className="json-tree"><JsonTree value={parsed.value} /></div> : <div className="json-empty">{parsed.ok ? t.noDoc : parsed.error}</div>)}
              {tab === 'table' && (tableRows && columns.length ? <div className="json-table-wrap"><table className="json-table"><thead><tr>{columns.map((col) => <th key={col}>{col}</th>)}</tr></thead><tbody>{tableRows.map((row, i) => <tr key={i}>{columns.map((col) => <td key={col}>{typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '')}</td>)}</tr>)}</tbody></table></div> : <div className="json-empty">{t.noRows}</div>)}
              {tab === 'schema' && (valid ? <CodeEditor value={schemaText} language="json" readOnly wrap className="ws-code-editor" /> : <div className="json-empty">{t.noDoc}</div>)}
              {tab === 'yaml' && (valid ? <CodeEditor value={yamlText} language="yaml" readOnly wrap className="ws-code-editor" /> : <div className="json-empty">{t.noDoc}</div>)}
              {tab === 'csv' && (tableRows ? <CodeEditor value={csvText} language="text" readOnly wrap className="ws-code-editor" /> : <div className="json-empty">{t.noRows}</div>)}
            </div>
          </WsPanel>
        </div>
      </div>

      <WsAside label={t.details}>
        <WsSection title={t.document}>
          {stats ? (
            <div className="wc-grid">
              <div className="wc-stat"><span>{t.size}</span><strong>{bytes}</strong></div>
              <div className="wc-stat"><span>{t.depth}</span><strong>{stats.depth}</strong></div>
              <div className="wc-stat"><span>{t.keys}</span><strong>{stats.keys}</strong></div>
              <div className="wc-stat"><span>{t.objects}</span><strong>{stats.objects}</strong></div>
              <div className="wc-stat"><span>{t.arrays}</span><strong>{stats.arrays}</strong></div>
              <div className="wc-stat"><span>{t.values}</span><strong>{stats.values}</strong></div>
            </div>
          ) : <p className="ws-aside-hint">{parsed.ok ? t.noDoc : `${t.invalid}：${parsed.error}`}</p>}
        </WsSection>
        <WsSection title={t.formatting}>
          <div className="ws-field">
            <span className="ws-field-label">{t.indentation}</span>
            <div className="ws-seg" role="radiogroup" aria-label={t.indentation}>
              {(['2', '4', 'tab'] as const).map((value) => <button key={value} type="button" role="radio" aria-checked={indent === value} className="ws-seg-btn" data-on={indent === value} onClick={() => setIndent(value)}>{value === '2' ? t.two : value === '4' ? t.four : t.tab}</button>)}
            </div>
          </div>
          <div style={{ marginTop: 12 }}><WsSwitch checked={sortKeys} onChange={setSortKeys} label={t.sort} /></div>
          <div style={{ marginTop: 12 }}><WsSwitch checked={jsonLines} onChange={setJsonLines} label={t.lines} /></div>
          <div className="json-actions">
            <button className="btn" type="button" disabled={!valid} onClick={beautify}>{t.beautify}</button>
            <button className="btn" type="button" disabled={!valid} onClick={minify}>{t.minify}</button>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">json-formatter</dd></div><div><dt>{c.outputType}</dt><dd>JSON · YAML · CSV</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
