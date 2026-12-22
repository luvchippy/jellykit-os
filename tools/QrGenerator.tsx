'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { copyText, downloadBlob } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsSection } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: { content: '内容', type: '类型', link: '链接', text: '文本', wifi: 'Wi-Fi', email: '邮箱', phone: '电话', value: '内容', placeholder: '输入网址或任意文本…', ssid: 'Wi-Fi 名称', pass: 'Wi-Fi 密码', style: '样式', ecc: '纠错级别', eccHint: '级别越高越抗污损，但二维码更密。', fg: '前景色', bg: '背景色', quiet: '留白', modules: 'PNG 尺寸', modulesUnit: '模块', copyContent: '复制内容', svg: 'SVG', png: 'PNG', aside: '二维码', copy: '复制', copied: '已复制', version: '版本', bytes: '字节' },
  en: { content: 'Content', type: 'Type', link: 'Link', text: 'Text', wifi: 'Wi-Fi', email: 'Email', phone: 'Phone', value: 'Content', placeholder: 'Enter a URL or any text…', ssid: 'Wi-Fi name', pass: 'Wi-Fi password', style: 'Style', ecc: 'Error correction', eccHint: 'Higher survives damage and logos, but makes a denser code.', fg: 'Foreground', bg: 'Background', quiet: 'Quiet zone', modules: 'PNG size', modulesUnit: 'modules', copyContent: 'Copy content', svg: 'SVG', png: 'PNG', aside: 'QR code', copy: 'Copy', copied: 'Copied', version: 'Version', bytes: 'bytes' },
  ja: { content: '内容', type: '種類', link: 'リンク', text: 'テキスト', wifi: 'Wi-Fi', email: 'メール', phone: '電話', value: '内容', placeholder: 'URL または任意のテキストを入力…', ssid: 'Wi-Fi 名', pass: 'Wi-Fi パスワード', style: 'スタイル', ecc: '誤り訂正', eccHint: '高いほど汚れやロゴに強いですが、コードは密になります。', fg: '前景色', bg: '背景色', quiet: '余白', modules: 'PNG サイズ', modulesUnit: 'モジュール', copyContent: '内容をコピー', svg: 'SVG', png: 'PNG', aside: 'QR コード', copy: 'コピー', copied: 'コピーしました', version: 'バージョン', bytes: 'バイト' },
  ko: { content: '내용', type: '종류', link: '링크', text: '텍스트', wifi: 'Wi-Fi', email: '이메일', phone: '전화', value: '내용', placeholder: 'URL 또는 임의의 텍스트 입력…', ssid: 'Wi-Fi 이름', pass: 'Wi-Fi 비밀번호', style: '스타일', ecc: '오류 정정', eccHint: '높을수록 손상과 로고에 강하지만 코드가 더 촘촘해집니다.', fg: '전경색', bg: '배경색', quiet: '여백', modules: 'PNG 크기', modulesUnit: '모듈', copyContent: '내용 복사', svg: 'SVG', png: 'PNG', aside: 'QR 코드', copy: '복사', copied: '복사됨', version: '버전', bytes: '바이트' },
  ru: { content: 'Содержимое', type: 'Тип', link: 'Ссылка', text: 'Текст', wifi: 'Wi-Fi', email: 'Email', phone: 'Телефон', value: 'Содержимое', placeholder: 'Введите URL или любой текст…', ssid: 'Имя Wi-Fi', pass: 'Пароль Wi-Fi', style: 'Стиль', ecc: 'Коррекция ошибок', eccHint: 'Чем выше уровень, тем устойчивее код к повреждениям, но он плотнее.', fg: 'Цвет', bg: 'Фон', quiet: 'Поля', modules: 'Размер PNG', modulesUnit: 'модулей', copyContent: 'Копировать содержимое', svg: 'SVG', png: 'PNG', aside: 'QR-код', copy: 'Копировать', copied: 'Скопировано', version: 'Версия', bytes: 'байт' },
};

type QrType = 'link' | 'text' | 'wifi' | 'email' | 'phone';
type Ecc = 'L' | 'M' | 'Q' | 'H';

export function QrGenerator({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const t = COPY[locale] ?? COPY.en;
  const [type, setType] = useState<QrType>('link');
  const [value, setValue] = useState('https://jellykit.site/');
  const [ssid, setSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [ecc, setEcc] = useState<Ecc>('M');
  const [fg, setFg] = useState('#111111');
  const [bg, setBg] = useState('#ffffff');
  const [quiet, setQuiet] = useState(4);
  const [pngModules, setPngModules] = useState(20);
  const [meta, setMeta] = useState({ version: 0, modules: 0, bytes: 0 });
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const content = type === 'wifi' ? `WIFI:T:WPA;S:${ssid};P:${wifiPass};;` : type === 'email' ? `mailto:${value}` : type === 'phone' ? `tel:${value}` : value;
  const safeContent = content || ' ';

  useEffect(() => {
    try {
      const qr = QRCode.create(safeContent, { errorCorrectionLevel: ecc });
      setMeta({ version: qr.version, modules: qr.modules.size, bytes: new TextEncoder().encode(content).length });
    } catch { setMeta({ version: 0, modules: 0, bytes: 0 }); }
  }, [safeContent, ecc, content]);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, safeContent, { width: 480, margin: quiet, color: { dark: fg, light: bg }, errorCorrectionLevel: ecc }).catch(() => {});
  }, [safeContent, quiet, fg, bg, ecc]);

  const copy = async () => {
    await copyText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const downloadPng = async () => {
    const width = Math.max(160, Math.min(1600, pngModules * Math.max(21, meta.modules || 21)));
    const off = document.createElement('canvas');
    await QRCode.toCanvas(off, safeContent, { width, margin: quiet, color: { dark: fg, light: bg }, errorCorrectionLevel: ecc });
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = 'qr.png';
    a.click();
  };

  const downloadSvg = async () => {
    const svg = await QRCode.toString(safeContent, { type: 'svg', margin: quiet, color: { dark: fg, light: bg }, errorCorrectionLevel: ecc });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'qr.svg');
  };

  const types: [QrType, string][] = [['link', t.link], ['text', t.text], ['wifi', t.wifi], ['email', t.email], ['phone', t.phone]];

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? t.copied : t.copyContent}</button>
        <button className="ws-act" type="button" onClick={() => { void downloadSvg(); }}><Icon name="download" size={14} />{t.svg}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => { void downloadPng(); }}><Icon name="download" size={14} />{t.png}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={content ? 'ok' : undefined} aria-hidden />{t.version} {meta.version} · {meta.modules}×{meta.modules} {t.modulesUnit} · {meta.bytes} {t.bytes}</WorkspaceStatus>
      <div className="ws-main">
        <div className="qr-stage">
          <canvas ref={canvasRef} className="qr-canvas" aria-label={`${t.aside}: ${content}`} />
          <code className="qr-caption">{content || ' '}</code>
        </div>
      </div>
      <WsAside label={t.aside}>
        <WsSection title={t.content}>
          <label className="ws-field">
            <span className="ws-field-label">{t.type}</span>
            <select className="ws-select" value={type} onChange={(e) => setType(e.target.value as QrType)}>
              {types.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          {type === 'wifi' ? (
            <>
              <label className="ws-field" style={{ marginTop: 12 }}><span className="ws-field-label">{t.ssid}</span><input className="ws-input" value={ssid} onChange={(e) => setSsid(e.target.value)} /></label>
              <label className="ws-field" style={{ marginTop: 12 }}><span className="ws-field-label">{t.pass}</span><input className="ws-input" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} /></label>
            </>
          ) : (
            <label className="ws-field" style={{ marginTop: 12 }}><span className="ws-field-label">{t.value}</span><input className="ws-input" value={value} onChange={(e) => setValue(e.target.value)} placeholder={t.placeholder} /></label>
          )}
        </WsSection>
        <WsSection title={t.style}>
          <div className="ws-field">
            <span className="ws-field-label">{t.ecc}</span>
            <div className="ws-seg" role="radiogroup" aria-label={t.ecc}>
              {(['L', 'M', 'Q', 'H'] as Ecc[]).map((level) => <button key={level} type="button" role="radio" aria-checked={ecc === level} className="ws-seg-btn" data-on={ecc === level} onClick={() => setEcc(level)}>{level}</button>)}
            </div>
            <small>{t.eccHint}</small>
          </div>
          <div className="qr-colors">
            <label className="ws-field"><span className="ws-field-label">{t.fg}</span><div className="qr-color-row"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /><input className="ws-input" value={fg} onChange={(e) => setFg(e.target.value)} /></div></label>
            <label className="ws-field"><span className="ws-field-label">{t.bg}</span><div className="qr-color-row"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /><input className="ws-input" value={bg} onChange={(e) => setBg(e.target.value)} /></div></label>
          </div>
          <label className="ws-field" style={{ marginTop: 12 }}><span className="ws-field-label">{t.quiet}<b>{quiet} {t.modulesUnit}</b></span><input className="ws-range" type="range" min={0} max={10} value={quiet} onChange={(e) => setQuiet(Number(e.target.value))} /></label>
          <label className="ws-field" style={{ marginTop: 12 }}><span className="ws-field-label">{t.modules}<b>{pngModules} {t.modulesUnit}</b></span><input className="ws-range" type="range" min={4} max={40} value={pngModules} onChange={(e) => setPngModules(Number(e.target.value))} /></label>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">qr-generator</dd></div><div><dt>{c.outputType}</dt><dd>PNG · SVG</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
