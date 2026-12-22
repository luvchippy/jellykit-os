'use client';

import { useEffect, useMemo, useState } from 'react';
import { copyText, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WorkspaceStatus } from '@/components/Workspace';

const ALGOS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
type Algo = (typeof ALGOS)[number];

const COPY: Record<string, Record<string, string>> = {
  zh: { text: '文本', files: '文件', input: '输入文本', placeholder: '输入要计算哈希的文本（UTF-8 编码）…', clear: '清空', hex: '十六进制', base64: 'Base64', uppercase: '大写', hmac: 'HMAC', hmacKey: 'HMAC 密钥', expected: '预期哈希', expectedHint: '粘贴一个预期哈希用于校验…', match: '匹配', mismatch: '不匹配', copy: '复制', copied: '已复制', drop: '把文件拖到这里，或点击选择', dropHint: '文件不会离开这台设备', bytes: '字节（UTF-8）已用 Web Crypto 计算', fileLabel: '文件哈希', empty: '空输入的哈希', hashOf: '哈希', status: '已用 Web Crypto 计算' },
  en: { text: 'Text', files: 'Files', input: 'Input text', placeholder: 'Text is encoded as UTF-8 before hashing…', clear: 'Clear', hex: 'Hex', base64: 'Base64', uppercase: 'Uppercase', hmac: 'HMAC', hmacKey: 'HMAC key', expected: 'Expected hash', expectedHint: 'Paste an expected hash to verify…', match: 'Match', mismatch: 'No match', copy: 'Copy', copied: 'Copied', drop: 'Drop a file here, or click to choose', dropHint: 'The file stays on this device', bytes: 'bytes (UTF-8) hashed with Web Crypto', fileLabel: 'File hash', empty: 'Hash of empty input', hashOf: 'Hash', status: 'Hashed with Web Crypto' },
  ja: { text: 'テキスト', files: 'ファイル', input: 'テキストを入力', placeholder: 'ハッシュ化するテキスト（UTF-8）…', clear: 'クリア', hex: '16 進', base64: 'Base64', uppercase: '大文字', hmac: 'HMAC', hmacKey: 'HMAC キー', expected: '期待するハッシュ', expectedHint: '照合用のハッシュを貼り付け…', match: '一致', mismatch: '不一致', copy: 'コピー', copied: 'コピーしました', drop: 'ファイルをドロップするかクリックして選択', dropHint: 'ファイルはこの端末から出ません', bytes: 'バイト（UTF-8）を Web Crypto で計算', fileLabel: 'ファイルハッシュ', empty: '空入力のハッシュ', hashOf: 'ハッシュ', status: 'Web Crypto で計算済み' },
  ko: { text: '텍스트', files: '파일', input: '텍스트 입력', placeholder: '해시할 텍스트(UTF-8 인코딩)…', clear: '지우기', hex: '16진수', base64: 'Base64', uppercase: '대문자', hmac: 'HMAC', hmacKey: 'HMAC 키', expected: '예상 해시', expectedHint: '검증할 예상 해시를 붙여넣기…', match: '일치', mismatch: '불일치', copy: '복사', copied: '복사됨', drop: '파일을 끌어다 놓거나 클릭해 선택', dropHint: '파일은 이 기기를 떠나지 않습니다', bytes: '바이트(UTF-8)를 Web Crypto로 계산', fileLabel: '파일 해시', empty: '빈 입력의 해시', hashOf: '해시', status: 'Web Crypto로 계산됨' },
  ru: { text: 'Текст', files: 'Файлы', input: 'Входной текст', placeholder: 'Текст кодируется в UTF-8 перед хешированием…', clear: 'Очистить', hex: 'Hex', base64: 'Base64', uppercase: 'Верхний регистр', hmac: 'HMAC', hmacKey: 'Ключ HMAC', expected: 'Ожидаемый хеш', expectedHint: 'Вставьте ожидаемый хеш для проверки…', match: 'Совпадает', mismatch: 'Не совпадает', copy: 'Копировать', copied: 'Скопировано', drop: 'Перетащите файл сюда или нажмите для выбора', dropHint: 'Файл остаётся на этом устройстве', bytes: 'байт (UTF-8) хешировано через Web Crypto', fileLabel: 'Хеш файла', empty: 'Хеш пустого ввода', hashOf: 'Хеш', status: 'Вычислено через Web Crypto' },
};

function toB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function toHex(bytes: Uint8Array, upper: boolean): string {
  const s = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return upper ? s.toUpperCase() : s;
}

export function HashGenerator({ locale }: { locale: Locale }) {
  const t = COPY[locale] ?? COPY.en;
  const [tab, setTab] = useState<'text' | 'files'>('text');
  const [input, setInput] = useState('');
  const [fileBytes, setFileBytes] = useState<ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState<'hex' | 'base64'>('hex');
  const [uppercase, setUppercase] = useState(false);
  const [hmac, setHmac] = useState(false);
  const [hmacKey, setHmacKey] = useState('');
  const [expected, setExpected] = useState('');
  const [hashes, setHashes] = useState<Record<Algo, string>>({ 'SHA-1': '', 'SHA-256': '', 'SHA-384': '', 'SHA-512': '' });
  const [copied, setCopied] = useState<Algo | ''>('');

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(async () => {
      const data = tab === 'files' ? fileBytes : new TextEncoder().encode(input).buffer;
      if (!data) { setHashes({ 'SHA-1': '', 'SHA-256': '', 'SHA-384': '', 'SHA-512': '' }); return; }
      const next: Record<Algo, string> = { 'SHA-1': '', 'SHA-256': '', 'SHA-384': '', 'SHA-512': '' };
      for (const algo of ALGOS) {
        try {
          let buf: ArrayBuffer;
          if (hmac && hmacKey) {
            const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(hmacKey), { name: 'HMAC', hash: algo }, false, ['sign']);
            buf = await crypto.subtle.sign('HMAC', key, data);
          } else {
            buf = await crypto.subtle.digest(algo, data);
          }
          const bytes = new Uint8Array(buf);
          next[algo] = format === 'base64' ? toB64(bytes) : toHex(bytes, uppercase);
        } catch { next[algo] = ''; }
      }
      if (alive) setHashes(next);
    }, 120);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tab, input, fileBytes, format, uppercase, hmac, hmacKey]);

  const status = useMemo(() => {
    if (tab === 'files') return fileBytes ? `${fileName} · ${formatBytes(fileBytes.byteLength)} · ${t.status}` : t.dropHint;
    return input ? `${new TextEncoder().encode(input).length} ${t.bytes}` : `${t.empty} · ${t.status}`;
  }, [tab, fileBytes, fileName, input, t]);

  const copy = async (algo: Algo) => {
    if (!hashes[algo]) return;
    await copyText(hashes[algo]);
    setCopied(algo);
    window.setTimeout(() => setCopied(''), 1400);
  };

  const expectedState = expected.trim() ? Object.values(hashes).some((h) => h && h.toLowerCase() === expected.trim().toLowerCase()) : null;

  return (
    <>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={tab === 'files' ? (fileBytes ? 'ok' : undefined) : input ? 'ok' : undefined} aria-hidden />{status}</WorkspaceStatus>
      <div className="ws-main">
        <div className="t5-wrap">
          <div className="t4-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'text'} data-active={tab === 'text'} onClick={() => setTab('text')}>{t.text}</button>
            <button type="button" role="tab" aria-selected={tab === 'files'} data-active={tab === 'files'} onClick={() => setTab('files')}>{t.files}</button>
          </div>
          <div className="t5-card">
            <header className="ws-panel-head"><h2 className="label ws-panel-title">{tab === 'files' ? t.files : t.input}</h2>{tab === 'text' && input && <div className="ws-panel-tools"><button className="ws-icon-btn" type="button" title={t.clear} aria-label={t.clear} onClick={() => setInput('')}><Icon name="close" size={15} /></button></div>}</header>
            {tab === 'text' ? (
              <textarea className="t5-input" aria-label={t.input} placeholder={t.placeholder} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
            ) : (
              <div className="t5-drop"><DropZone label={t.drop} hint={t.dropHint} onFiles={(files) => { const f = files[0]; if (f) { setFileName(f.name); void f.arrayBuffer().then(setFileBytes); } }} /></div>
            )}
          </div>
          <div className="t5-options">
            <div className="ws-seg t4-seg" role="radiogroup" aria-label="Format">
              <button type="button" role="radio" aria-checked={format === 'hex'} className="ws-seg-btn" data-on={format === 'hex'} onClick={() => setFormat('hex')}>{t.hex}</button>
              <button type="button" role="radio" aria-checked={format === 'base64'} className="ws-seg-btn" data-on={format === 'base64'} onClick={() => setFormat('base64')}>{t.base64}</button>
            </div>
            <label className="t4-check"><input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /><span>{t.uppercase}</span></label>
            <label className="t4-check"><input type="checkbox" checked={hmac} onChange={(e) => setHmac(e.target.checked)} /><span>{t.hmac}</span></label>
            {hmac && <input className="ws-input t5-key" value={hmacKey} onChange={(e) => setHmacKey(e.target.value)} placeholder={t.hmacKey} aria-label={t.hmacKey} />}
          </div>
          <div className="t5-results">
            {ALGOS.map((algo) => (
              <div className="t5-row" key={algo}>
                <span className="t5-algo">{algo}</span>
                <code className="t5-hash">{hashes[algo] || '—'}</code>
                <button className="ws-icon-btn" type="button" disabled={!hashes[algo]} title={`${t.copy} ${algo}`} aria-label={`${t.copy} ${algo}`} onClick={() => copy(algo)}><Icon name={copied === algo ? 'check' : 'copy'} size={14} /></button>
              </div>
            ))}
          </div>
          <label className="t5-expected">
            <span className="ws-field-label">{t.expected}</span>
            <input className="ws-input" value={expected} onChange={(e) => setExpected(e.target.value)} placeholder={t.expectedHint} aria-label={t.expected} />
            {expectedState !== null && <small data-match={expectedState}>{expectedState ? t.match : t.mismatch}</small>}
          </label>
        </div>
      </div>
    </>
  );
}
