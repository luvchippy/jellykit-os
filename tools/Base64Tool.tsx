'use client';

import { useMemo, useRef, useState } from 'react';
import { copyText } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WorkspaceStatus, WsPanel } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: { text: '文本', file: '文件', encode: '编码', decode: '解码', urlSafe: 'URL 安全（base64url）', useOutput: '把输出作为输入', input: '输入', output: '输出', placeholderEncode: '输入要编码的文本…', placeholderDecode: '粘贴 Base64 字符串…', encoded: '已在本地编码', decoded: '已在本地解码', prompt: '输入文本或粘贴 Base64', invalid: '输入不是有效的 Base64', copy: '复制输出', clear: '清空', drop: '把文件拖到这里，或点击选择', dropHint: '文件不会离开这台设备', fileOut: '文件 Base64 结果', copied: '已复制', statusBytes: '字节' },
  en: { text: 'Text', file: 'File', encode: 'Encode', decode: 'Decode', urlSafe: 'URL-safe (base64url)', useOutput: 'Use output as input', input: 'Input', output: 'Output', placeholderEncode: 'Type or paste text to encode…', placeholderDecode: 'Paste a Base64 string…', encoded: 'Encoded locally', decoded: 'Decoded locally', prompt: 'Type or paste a Base64 string', invalid: 'That input is not valid Base64', copy: 'Copy output', clear: 'Clear', drop: 'Drop a file here, or click to choose', dropHint: 'The file stays on this device', fileOut: 'File Base64 output', copied: 'Copied', statusBytes: 'bytes' },
  ja: { text: 'テキスト', file: 'ファイル', encode: 'エンコード', decode: 'デコード', urlSafe: 'URL セーフ（base64url）', useOutput: '出力を入力に使う', input: '入力', output: '出力', placeholderEncode: 'エンコードするテキストを入力…', placeholderDecode: 'Base64 文字列を貼り付け…', encoded: 'ローカルでエンコード済み', decoded: 'ローカルでデコード済み', prompt: 'テキストを入力するか Base64 を貼り付け', invalid: '有効な Base64 ではありません', copy: '出力をコピー', clear: 'クリア', drop: 'ファイルをドロップするかクリックして選択', dropHint: 'ファイルはこの端末から出ません', fileOut: 'ファイルの Base64 結果', copied: 'コピーしました', statusBytes: 'バイト' },
  ko: { text: '텍스트', file: '파일', encode: '인코딩', decode: '디코딩', urlSafe: 'URL 안전(base64url)', useOutput: '출력을 입력으로 사용', input: '입력', output: '출력', placeholderEncode: '인코딩할 텍스트를 입력…', placeholderDecode: 'Base64 문자열을 붙여넣기…', encoded: '로컬에서 인코딩됨', decoded: '로컬에서 디코딩됨', prompt: '텍스트를 입력하거나 Base64를 붙여넣으세요', invalid: '유효한 Base64가 아닙니다', copy: '출력 복사', clear: '지우기', drop: '파일을 끌어다 놓거나 클릭해 선택', dropHint: '파일은 이 기기를 떠나지 않습니다', fileOut: '파일 Base64 결과', copied: '복사됨', statusBytes: '바이트' },
  ru: { text: 'Текст', file: 'Файл', encode: 'Кодировать', decode: 'Декодировать', urlSafe: 'URL-safe (base64url)', useOutput: 'Использовать вывод как ввод', input: 'Ввод', output: 'Вывод', placeholderEncode: 'Введите текст для кодирования…', placeholderDecode: 'Вставьте строку Base64…', encoded: 'Закодировано локально', decoded: 'Декодировано локально', prompt: 'Введите текст или вставьте Base64', invalid: 'Это не корректный Base64', copy: 'Копировать вывод', clear: 'Очистить', drop: 'Перетащите файл сюда или нажмите для выбора', dropHint: 'Файл остаётся на этом устройстве', fileOut: 'Base64-результат файла', copied: 'Скопировано', statusBytes: 'байт' },
};

function bytesToB64(bytes: Uint8Array, urlSafe: boolean): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const out = btoa(binary);
  return urlSafe ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
}
function b64ToBytes(input: string): Uint8Array {
  const clean = input.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function Base64Tool({ locale }: { locale: Locale }) {
  const t = COPY[locale] ?? COPY.en;
  const [tab, setTab] = useState<'text' | 'file'>('text');
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fileText, setFileText] = useState('');
  const [fileName, setFileName] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const decoded = useMemo(() => {
    if (mode !== 'decode') return { text: '', error: false };
    if (!input.trim()) return { text: '', error: false };
    try { return { text: new TextDecoder().decode(b64ToBytes(input)), error: false }; }
    catch { return { text: '', error: true }; }
  }, [mode, input]);

  const output = useMemo(() => {
    if (tab === 'file') return fileText;
    if (mode === 'decode') return decoded.text;
    if (!input) return '';
    try { return bytesToB64(new TextEncoder().encode(input), urlSafe); } catch { return ''; }
  }, [tab, fileText, mode, input, decoded.text, urlSafe]);

  const copy = async () => {
    if (!output) return;
    await copyText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const useOutput = () => {
    if (!output) return;
    setTab('text');
    setInput(output);
    setMode(mode === 'encode' ? 'decode' : 'encode');
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    const bytes = new Uint8Array(await file.arrayBuffer());
    setFileText(bytesToB64(bytes, urlSafe));
  };

  const status = tab === 'file'
    ? (fileText ? `${fileName} · ${bytesToB64(new TextEncoder().encode(fileText), false).length} ${t.statusBytes}` : t.prompt)
    : decoded.error ? t.invalid : output ? (mode === 'encode' ? t.encoded : t.decoded) : t.prompt;

  return (
    <>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={decoded.error ? 'error' : output ? 'ok' : undefined} aria-hidden />{status}</WorkspaceStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'text'} data-active={tab === 'text'} onClick={() => setTab('text')}>{t.text}</button>
            <button type="button" role="tab" aria-selected={tab === 'file'} data-active={tab === 'file'} onClick={() => setTab('file')}>{t.file}</button>
          </div>
          {tab === 'text' && (
            <div className="t4-toolbar">
              <div className="ws-seg t4-seg" role="radiogroup" aria-label="Mode">
                <button type="button" role="radio" aria-checked={mode === 'encode'} className="ws-seg-btn" data-on={mode === 'encode'} onClick={() => setMode('encode')}>{t.encode}</button>
                <button type="button" role="radio" aria-checked={mode === 'decode'} className="ws-seg-btn" data-on={mode === 'decode'} onClick={() => setMode('decode')}>{t.decode}</button>
              </div>
              <label className="t4-check"><input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} /><span>{t.urlSafe}</span></label>
              <button className="btn t4-use" type="button" disabled={!output} onClick={useOutput}>{t.useOutput}</button>
            </div>
          )}
          <div className="t4-grid">
            <WsPanel
              title={tab === 'file' ? t.file : t.input}
              tools={tab === 'text' ? (input ? <button className="ws-icon-btn" type="button" title={t.clear} aria-label={t.clear} onClick={() => setInput('')}><Icon name="close" size={15} /></button> : undefined) : undefined}
            >
              {tab === 'file' ? (
                <div className="ws-drop-body"><DropZone label={t.drop} hint={t.dropHint} onFiles={(files) => { void readFile(files[0]); }} /></div>
              ) : (
                <textarea ref={inputRef} className="t4-textarea" aria-label={t.input} placeholder={mode === 'encode' ? t.placeholderEncode : t.placeholderDecode} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} wrap="off" />
              )}
            </WsPanel>
            <WsPanel
              title={tab === 'file' ? t.fileOut : t.output}
              tools={output ? <button className="ws-icon-btn" type="button" title={copied ? t.copied : t.copy} aria-label={t.copy} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={15} /></button> : undefined}
            >
              {decoded.error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{t.invalid}</div></div>
              ) : (
                <textarea className="t4-textarea" readOnly aria-label={t.output} value={output} spellCheck={false} wrap="off" placeholder={mode === 'encode' ? t.output : t.output} />
              )}
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
