'use client';

import { useState } from 'react';
import { copyText, downloadBlob } from '@/lib/format';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type CharMap = Record<string, string>;

const seq = (start: number, count = 26) => Array.from({ length: count }, (_, i) => start + i);

function rangeMap(upper: number, lower: number, digits?: number): CharMap {
  const map: CharMap = {};
  for (let i = 0; i < 26; i++) {
    map[String.fromCharCode(65 + i)] = String.fromCodePoint(upper + i);
    map[String.fromCharCode(97 + i)] = String.fromCodePoint(lower + i);
  }
  if (digits !== undefined) {
    for (let i = 0; i < 10; i++) map[String.fromCharCode(48 + i)] = String.fromCodePoint(digits + i);
  }
  return map;
}

function pairMap(upper: number[], lower: number[], digits?: number[]): CharMap {
  const map: CharMap = {};
  upper.forEach((code, i) => { map[String.fromCharCode(65 + i)] = String.fromCodePoint(code); });
  lower.forEach((code, i) => { map[String.fromCharCode(97 + i)] = String.fromCodePoint(code); });
  digits?.forEach((code, i) => { map[String.fromCharCode(48 + i)] = String.fromCodePoint(code); });
  return map;
}

function mapped(map: CharMap): (text: string) => string {
  return (text) => [...text].map((ch) => map[ch] ?? ch).join('');
}

function overlay(text: string, mark: string): string {
  return [...text].map((ch) => (/\s/.test(ch) ? ch : ch + mark)).join('');
}

function fullwidth(text: string): string {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code === 32) return '\u3000';
    if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xFEE0);
    return ch;
  }).join('');
}

function spaced(text: string): string {
  return text.split('\n').map((line) => [...line].join(' ')).join('\n');
}

const BOLD = rangeMap(0x1D400, 0x1D41A, 0x1D7CE);
const ITALIC = rangeMap(0x1D434, 0x1D44E);
ITALIC.h = 'ℎ';
const BOLD_ITALIC = rangeMap(0x1D468, 0x1D482);
const SANS = rangeMap(0x1D5A0, 0x1D5BA, 0x1D7E2);
const SANS_BOLD = rangeMap(0x1D5D4, 0x1D5EE, 0x1D7EC);
const SANS_ITALIC = rangeMap(0x1D608, 0x1D622);
const SANS_BOLD_ITALIC = rangeMap(0x1D63C, 0x1D656);
const SCRIPT = pairMap(
  [0x1D49C, 0x212C, 0x1D49E, 0x1D49F, 0x2130, 0x2131, 0x1D4A2, 0x210B, 0x2110, 0x1D4A5, 0x1D4A6, 0x2112, 0x2133, 0x1D4A9, 0x1D4AA, 0x1D4AB, 0x1D4AC, 0x211B, 0x1D4AE, 0x1D4AF, 0x1D4B0, 0x1D4B1, 0x1D4B2, 0x1D4B3, 0x1D4B4, 0x1D4B5],
  [0x1D4B6, 0x1D4B7, 0x1D4B8, 0x1D4B9, 0x212F, 0x1D4BB, 0x210A, 0x1D4BD, 0x1D4BE, 0x1D4BF, 0x1D4C0, 0x1D4C1, 0x1D4C2, 0x1D4C3, 0x2134, 0x1D4C5, 0x1D4C6, 0x1D4C7, 0x1D4C8, 0x1D4C9, 0x1D4CA, 0x1D4CB, 0x1D4CC, 0x1D4CD, 0x1D4CE, 0x1D4CF],
);
const BOLD_SCRIPT = rangeMap(0x1D4D0, 0x1D4EA);
const FRAKTUR = rangeMap(0x1D504, 0x1D51E);
Object.assign(FRAKTUR, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' });
const BOLD_FRAKTUR = rangeMap(0x1D56C, 0x1D586);
const DOUBLE_STRUCK = rangeMap(0x1D538, 0x1D552, 0x1D7D8);
Object.assign(DOUBLE_STRUCK, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' });
const MONOSPACE = rangeMap(0x1D670, 0x1D68A, 0x1D7F6);
const CIRCLED = pairMap(seq(0x24B6), seq(0x24D0), [0x24EA, ...seq(0x2460, 9)]);
const CIRCLED_BLACK = pairMap(seq(0x1F150), seq(0x1F150), [0x24FF, ...seq(0x2776, 9)]);
const SQUARED = pairMap(seq(0x1F130), seq(0x1F130));
const SQUARED_BLACK = pairMap(seq(0x1F170), seq(0x1F170));
const PARENTHESIZED = pairMap(seq(0x249C), seq(0x249C));
const REGIONAL = pairMap(seq(0x1F1E6), seq(0x1F1E6));

const SMALL_CAPS: CharMap = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
function smallCaps(text: string): string {
  return [...text].map((ch) => SMALL_CAPS[ch.toLowerCase()] ?? ch).join('');
}

const FLIP: CharMap = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙', ',': 'ˌ', "'": ',', '"': '„', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '&': '⅋', '_': '‾' };
function upsideDown(text: string): string {
  return [...text].reverse().map((ch) => FLIP[ch.toLowerCase()] ?? ch).join('');
}

const LEET: CharMap = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', b: '8', g: '9', l: '1' };
const CYRILLIC = mapped({ A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', I: 'І', J: 'Ј', K: 'К', M: 'М', O: 'О', P: 'Р', R: 'Я', S: 'Ѕ', T: 'Т', U: 'Ц', V: 'Ѵ', W: 'Ѡ', X: 'Х', Y: 'У', Z: 'З', a: 'а', b: 'ь', c: 'с', e: 'е', i: 'і', j: 'ј', k: 'к', m: 'м', n: 'п', o: 'о', p: 'р', r: 'г', s: 'ѕ', t: 'т', u: 'и', v: 'ѵ', w: 'ѡ', x: 'х', y: 'у', z: 'з' });
const GREEK = mapped({ A: 'Α', B: 'Β', E: 'Ε', Z: 'Ζ', H: 'Η', I: 'Ι', K: 'Κ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Ρ', T: 'Τ', X: 'Χ', Y: 'Υ', a: 'α', b: 'β', e: 'ε', i: 'ι', k: 'κ', n: 'η', o: 'ο', p: 'ρ', t: 'τ', u: 'υ', v: 'ν', x: 'χ', y: 'γ', z: 'ζ' });

const STYLES: { key: string; zh: string; en: string; fn: (text: string) => string }[] = [
  { key: 'bold', zh: '粗体', en: 'Bold', fn: mapped(BOLD) },
  { key: 'italic', zh: '斜体', en: 'Italic', fn: mapped(ITALIC) },
  { key: 'bold-italic', zh: '粗斜体', en: 'Bold italic', fn: mapped(BOLD_ITALIC) },
  { key: 'sans', zh: '无衬线', en: 'Sans-serif', fn: mapped(SANS) },
  { key: 'sans-bold', zh: '无衬线粗体', en: 'Sans bold', fn: mapped(SANS_BOLD) },
  { key: 'sans-italic', zh: '无衬线斜体', en: 'Sans italic', fn: mapped(SANS_ITALIC) },
  { key: 'sans-bold-italic', zh: '无衬线粗斜体', en: 'Sans bold italic', fn: mapped(SANS_BOLD_ITALIC) },
  { key: 'script', zh: '手写体', en: 'Script', fn: mapped(SCRIPT) },
  { key: 'bold-script', zh: '粗手写体', en: 'Bold script', fn: mapped(BOLD_SCRIPT) },
  { key: 'fraktur', zh: '哥特体', en: 'Fraktur', fn: mapped(FRAKTUR) },
  { key: 'bold-fraktur', zh: '粗哥特体', en: 'Bold fraktur', fn: mapped(BOLD_FRAKTUR) },
  { key: 'double-struck', zh: '空心字', en: 'Double-struck', fn: mapped(DOUBLE_STRUCK) },
  { key: 'monospace', zh: '等宽', en: 'Monospace', fn: mapped(MONOSPACE) },
  { key: 'circled', zh: '圆圈字', en: 'Circled', fn: mapped(CIRCLED) },
  { key: 'circled-black', zh: '实心圆圈', en: 'Circled black', fn: mapped(CIRCLED_BLACK) },
  { key: 'squared', zh: '方框字', en: 'Squared', fn: mapped(SQUARED) },
  { key: 'squared-black', zh: '实心方框', en: 'Squared black', fn: mapped(SQUARED_BLACK) },
  { key: 'parenthesized', zh: '括号字', en: 'Parenthesized', fn: mapped(PARENTHESIZED) },
  { key: 'fullwidth', zh: '全角', en: 'Fullwidth', fn: fullwidth },
  { key: 'small-caps', zh: '小型大写', en: 'Small caps', fn: smallCaps },
  { key: 'upside-down', zh: '倒置', en: 'Upside down', fn: upsideDown },
  { key: 'strikethrough', zh: '删除线', en: 'Strikethrough', fn: (text) => overlay(text, '\u0336') },
  { key: 'underline', zh: '下划线', en: 'Underline', fn: (text) => overlay(text, '\u0332') },
  { key: 'slashed', zh: '斜线', en: 'Slashed', fn: (text) => overlay(text, '\u0338') },
  { key: 'regional', zh: '旗帜字母', en: 'Regional', fn: mapped(REGIONAL) },
  { key: 'spaced', zh: '宽间距', en: 'Spaced', fn: spaced },
  { key: 'leet', zh: '黑客体', en: 'Leet', fn: (text) => [...text].map((ch) => LEET[ch.toLowerCase()] ?? ch).join('') },
  { key: 'dotted', zh: '点阵', en: 'Dotted', fn: (text) => overlay(text, '\u0307') },
  { key: 'cyrillic', zh: '西里尔风', en: 'Cyrillic', fn: CYRILLIC },
  { key: 'greek', zh: '希腊风', en: 'Greek', fn: GREEK },
];

/** Fancy Text Generator: one input and a centred list of 30 Unicode styles, each with its own copy button (T5). */
export default function FancyTextGeneratorPage({ locale }: PageProps) {
  const tool = useTool('fancy-text-generator');
  const c = wsCopy(locale);
  const [copiedKey, setCopiedKey] = useState('');
  if (!tool.spec) return <ToolLoading />;
  const results = STYLES.map((style) => ({ ...style, value: style.fn(tool.text) }));
  const styleCount = `${STYLES.length} ${uiText(locale, '种样式', 'styles')}`;
  const allText = results.map((row) => `${uiText(locale, row.zh, row.en)}: ${row.value}`).join('\n');
  const copyOne = async (key: string, value: string) => {
    if (!value) return;
    if (await copyText(value)) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? '' : current)), 1400);
    }
  };
  const copyAll = async () => {
    if (!tool.text) return;
    if (await copyText(allText)) {
      setCopiedKey('__all__');
      window.setTimeout(() => setCopiedKey((current) => (current === '__all__' ? '' : current)), 1400);
    }
  };
  const exportAll = () => {
    if (tool.text) downloadBlob(new Blob([allText], { type: 'text/plain;charset=utf-8' }), 'fancy-text-generator.txt');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyAll()} disabled={!tool.text}>
          <Icon name={copiedKey === '__all__' ? 'check' : 'copy'} size={14} />{copiedKey === '__all__' ? c.copied : uiText(locale, '复制全部', 'Copy all')}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportAll} disabled={!tool.text}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.text ? 'ok' : undefined}>
        {tool.text ? `${styleCount} · ${[...tool.text].length} ${c.chars}` : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={specText(locale, 'Text')}
          meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
          bodyClassName="tk-card-body--flush"
        >
          <textarea className="t5-input" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
        </Card>
        <Card title={c.result} meta={styleCount}>
          {results.map((row) => (
            <div className="t5-row" key={row.key}>
              <span className="t5-algo">{uiText(locale, row.zh, row.en)}</span>
              <span className="t5-hash" style={{ whiteSpace: 'pre-wrap' }}>{row.value || '—'}</span>
              <CopyIconButton onClick={() => void copyOne(row.key, row.value)} label={copiedKey === row.key ? c.copied : c.copy} done={copiedKey === row.key} disabled={!row.value} />
            </div>
          ))}
        </Card>
      </Center>
    </>
  );
}
