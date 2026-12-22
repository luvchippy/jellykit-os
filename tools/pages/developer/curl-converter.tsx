'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WorkspaceActions } from '@/components/Workspace';
import { Card, Center, PageProps, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Target = 'fetch' | 'axios' | 'python' | 'go' | 'php';

interface ParsedCurl {
  method: string;
  url: string;
  headers: [string, string][];
  data: string;
  form: [string, string][];
  error?: string;
}

const TARGETS: { id: Target; label: string; ext: string; lang: 'javascript' | 'python' | 'text' }[] = [
  { id: 'fetch', label: 'fetch', ext: '.js', lang: 'javascript' },
  { id: 'axios', label: 'Axios', ext: '.js', lang: 'javascript' },
  { id: 'python', label: 'Python', ext: '.py', lang: 'python' },
  { id: 'go', label: 'Go', ext: '.go', lang: 'text' },
  { id: 'php', label: 'PHP', ext: '.php', lang: 'text' },
];

const VALUE_FLAGS = new Set([
  '-X', '--request', '-H', '--header', '-d', '--data', '--data-raw', '--data-binary', '--data-urlencode', '--data-ascii',
  '-F', '--form', '-u', '--user', '-b', '--cookie', '-A', '--user-agent', '-e', '--referer', '--url',
  '-o', '--output', '-x', '--proxy', '--connect-timeout', '--max-time', '-m', '--cacert', '--cert', '--key', '--resolve',
]);
const SHORT_WITH_VALUE = ['X', 'H', 'd', 'F', 'u', 'b', 'A', 'e', 'o', 'x', 'm'];

function tokenize(input: string): string[] {
  const source = input.replace(/\\\r?\n/g, ' ');
  const tokens: string[] = [];
  let current = '';
  let quote = '';
  let has = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quote === "'") {
      if (ch === "'") quote = '';
      else current += ch;
      has = true;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') {
        quote = '';
        continue;
      }
      if (ch === '\\' && i + 1 < source.length) {
        const next = source[i + 1];
        if (next === '"' || next === '\\' || next === '$' || next === String.fromCharCode(96)) {
          current += next;
          i += 1;
          continue;
        }
        if (next === 'n') {
          current += '\n';
          i += 1;
          continue;
        }
        if (next === 't') {
          current += '\t';
          i += 1;
          continue;
        }
      }
      current += ch;
      has = true;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      has = true;
      continue;
    }
    if (ch === '\\' && i + 1 < source.length) {
      const next = source[i + 1];
      if (next === '\r' || next === '\n') continue;
      current += next;
      i += 1;
      has = true;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      if (has) {
        tokens.push(current);
        current = '';
        has = false;
      }
      continue;
    }
    current += ch;
    has = true;
  }
  if (has) tokens.push(current);
  return tokens;
}

function base64(value: string): string {
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  } catch {
    return '';
  }
}

function prettyJson(value: string): string | null {
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return null;
  }
}

function parseCurl(input: string): ParsedCurl {
  const tokens = tokenize(input);
  if (tokens[0] && tokens[0].toLowerCase() === 'curl') tokens.shift();
  const empty: ParsedCurl = { method: 'GET', url: '', headers: [], data: '', form: [], error: 'empty' };
  if (!tokens.length) return empty;

  let method = '';
  let url = '';
  let forceGet = false;
  let head = false;
  const headers: [string, string][] = [];
  const dataParts: string[] = [];
  const form: [string, string][] = [];

  const addHeader = (raw: string) => {
    const idx = raw.indexOf(':');
    if (idx > 0) headers.push([raw.slice(0, idx).trim(), raw.slice(idx + 1).trim()]);
  };

  for (let i = 0; i < tokens.length; i += 1) {
    let token = tokens[i];
    let inlineValue = '';
    if (token.startsWith('--') && token.includes('=')) {
      const idx = token.indexOf('=');
      inlineValue = token.slice(idx + 1);
      token = token.slice(0, idx);
    } else if (token.startsWith('-') && !token.startsWith('--') && token.length > 2 && SHORT_WITH_VALUE.includes(token[1])) {
      inlineValue = token.slice(2);
      token = token.slice(0, 2);
    }
    if (token.startsWith('-') && token !== '-') {
      const flag = token;
      const takeValue = () => {
        if (inlineValue) return inlineValue;
        i += 1;
        return tokens[i] ?? '';
      };
      if (flag === '-X' || flag === '--request') method = takeValue().toUpperCase();
      else if (flag === '-H' || flag === '--header') addHeader(takeValue());
      else if (flag === '-d' || flag === '--data' || flag === '--data-raw' || flag === '--data-binary' || flag === '--data-urlencode' || flag === '--data-ascii') dataParts.push(takeValue());
      else if (flag === '-F' || flag === '--form') {
        const raw = takeValue();
        const idx = raw.indexOf('=');
        if (idx > 0) form.push([raw.slice(0, idx).trim(), raw.slice(idx + 1).replace(/^[<@]/, '')]);
      } else if (flag === '-u' || flag === '--user') {
        headers.push(['Authorization', 'Basic ' + base64(takeValue())]);
      } else if (flag === '-b' || flag === '--cookie') headers.push(['Cookie', takeValue()]);
      else if (flag === '-A' || flag === '--user-agent') headers.push(['User-Agent', takeValue()]);
      else if (flag === '-e' || flag === '--referer') headers.push(['Referer', takeValue()]);
      else if (flag === '--url') url = takeValue();
      else if (flag === '-I' || flag === '--head') head = true;
      else if (flag === '-G' || flag === '--get') forceGet = true;
      else if (VALUE_FLAGS.has(flag)) takeValue();
      continue;
    }
    if (!url) url = token;
  }

  let data = dataParts.join('&');
  if (forceGet) {
    if (data) url += (url.includes('?') ? '&' : '?') + data;
    data = '';
  }
  if (!method) method = head ? 'HEAD' : data || form.length ? 'POST' : 'GET';
  if (!url) return { method, url: '', headers, data, form, error: 'url' };
  if (data && !headers.some(([key]) => key.toLowerCase() === 'content-type')) {
    headers.push(['Content-Type', prettyJson(data) ? 'application/json' : 'application/x-www-form-urlencoded']);
  }
  return { method, url, headers, data, form };
}

function headerLines(headers: [string, string][], indent: string): string[] {
  return headers.map(([key, value]) => indent + JSON.stringify(key) + ': ' + JSON.stringify(value) + ',');
}

function toFetch(parsed: ParsedCurl): string {
  const lines: string[] = [];
  if (parsed.form.length) {
    lines.push('const form = new FormData();');
    parsed.form.forEach(([key, value]) => lines.push('form.append(' + JSON.stringify(key) + ', ' + JSON.stringify(value) + ');'));
    lines.push('');
  }
  lines.push('const res = await fetch(' + JSON.stringify(parsed.url) + ', {');
  lines.push('  method: ' + JSON.stringify(parsed.method) + ',');
  if (parsed.headers.length) {
    lines.push('  headers: {');
    headerLines(parsed.headers, '    ').forEach((line) => lines.push(line));
    lines.push('  },');
  }
  if (parsed.form.length) lines.push('  body: form,');
  else if (parsed.data) {
    const json = prettyJson(parsed.data);
    if (json) lines.push('  body: JSON.stringify(' + json.replace(/\n/g, '\n  ') + '),');
    else lines.push('  body: ' + JSON.stringify(parsed.data) + ',');
  }
  lines.push('});');
  lines.push('');
  lines.push('const data = await res.json();');
  return lines.join('\n');
}

function toAxios(parsed: ParsedCurl): string {
  const lines: string[] = ['import axios from "axios";', ''];
  if (parsed.form.length) {
    lines.push('const form = new FormData();');
    parsed.form.forEach(([key, value]) => lines.push('form.append(' + JSON.stringify(key) + ', ' + JSON.stringify(value) + ');'));
    lines.push('');
  }
  lines.push('const { data } = await axios.request({');
  lines.push('  url: ' + JSON.stringify(parsed.url) + ',');
  lines.push('  method: ' + JSON.stringify(parsed.method.toLowerCase()) + ',');
  if (parsed.headers.length) {
    lines.push('  headers: {');
    headerLines(parsed.headers, '    ').forEach((line) => lines.push(line));
    lines.push('  },');
  }
  if (parsed.form.length) lines.push('  data: form,');
  else if (parsed.data) {
    const json = prettyJson(parsed.data);
    if (json) lines.push('  data: ' + json.replace(/\n/g, '\n  ') + ',');
    else lines.push('  data: ' + JSON.stringify(parsed.data) + ',');
  }
  lines.push('});');
  return lines.join('\n');
}

function toPython(parsed: ParsedCurl): string {
  const lines: string[] = ['import requests', ''];
  lines.push('url = ' + JSON.stringify(parsed.url));
  if (parsed.headers.length) {
    lines.push('headers = {');
    parsed.headers.forEach(([key, value]) => lines.push('    ' + JSON.stringify(key) + ': ' + JSON.stringify(value) + ','));
    lines.push('}');
  }
  if (parsed.form.length) {
    lines.push('files = {');
    parsed.form.forEach(([key, value]) => lines.push('    ' + JSON.stringify(key) + ': (None, ' + JSON.stringify(value) + '),'));
    lines.push('}');
  } else if (parsed.data) {
    lines.push('data = ' + JSON.stringify(parsed.data));
  }
  const args = ['url'];
  if (parsed.headers.length) args.push('headers=headers');
  if (parsed.form.length) args.push('files=files');
  else if (parsed.data) args.push('data=data');
  const fn = parsed.method.toLowerCase();
  if (['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].indexOf(fn) >= 0) {
    lines.push('response = requests.' + fn + '(' + args.join(', ') + ')');
  } else {
    lines.push('response = requests.request(' + JSON.stringify(parsed.method) + ', ' + args.join(', ') + ')');
  }
  lines.push('');
  lines.push('print(response.status_code)');
  lines.push('print(response.text)');
  return lines.join('\n');
}

function goString(value: string): string {
  if (value.indexOf(String.fromCharCode(96)) < 0) return String.fromCharCode(96) + value + String.fromCharCode(96);
  return JSON.stringify(value);
}

function toGo(parsed: ParsedCurl): string {
  const imports: string[] = [];
  if (parsed.form.length) imports.push('"bytes"', '"mime/multipart"');
  else if (parsed.data) imports.push('"strings"');
  imports.push('"fmt"', '"io"', '"net/http"');
  const lines: string[] = ['package main', '', 'import ('];
  imports.forEach((item) => lines.push('	' + item));
  lines.push(')', '', 'func main() {');
  if (parsed.form.length) {
    lines.push('	var buf bytes.Buffer');
    lines.push('	writer := multipart.NewWriter(&buf)');
    parsed.form.forEach(([key, value]) => lines.push('	writer.WriteField(' + JSON.stringify(key) + ', ' + JSON.stringify(value) + ')'));
    lines.push('	writer.Close()');
    lines.push('	req, err := http.NewRequest(' + JSON.stringify(parsed.method) + ', ' + JSON.stringify(parsed.url) + ', &buf)');
  } else if (parsed.data) {
    lines.push('	payload := strings.NewReader(' + goString(parsed.data) + ')');
    lines.push('	req, err := http.NewRequest(' + JSON.stringify(parsed.method) + ', ' + JSON.stringify(parsed.url) + ', payload)');
  } else {
    lines.push('	req, err := http.NewRequest(' + JSON.stringify(parsed.method) + ', ' + JSON.stringify(parsed.url) + ', nil)');
  }
  lines.push('	if err != nil {', '		panic(err)', '	}');
  if (parsed.form.length) lines.push('	req.Header.Set("Content-Type", writer.FormDataContentType())');
  parsed.headers.forEach(([key, value]) => lines.push('	req.Header.Set(' + JSON.stringify(key) + ', ' + JSON.stringify(value) + ')'));
  lines.push('	res, err := http.DefaultClient.Do(req)');
  lines.push('	if err != nil {', '		panic(err)', '	}');
  lines.push('	defer res.Body.Close()');
  lines.push('	resBody, err := io.ReadAll(res.Body)', '	if err != nil {', '		panic(err)', '	}');
  lines.push('	fmt.Println(string(resBody))', '}');
  return lines.join('\n');
}

function phpString(value: string): string {
  return "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

function toPhp(parsed: ParsedCurl): string {
  const lines: string[] = ['<?php', ''];
  lines.push('$ch = curl_init(' + phpString(parsed.url) + ');');
  if (parsed.method !== 'GET') lines.push('curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ' + phpString(parsed.method) + ');');
  lines.push('curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);');
  if (parsed.headers.length) {
    lines.push('curl_setopt($ch, CURLOPT_HTTPHEADER, [');
    parsed.headers.forEach(([key, value]) => lines.push('    ' + phpString(key + ': ' + value) + ','));
    lines.push(']);');
  }
  if (parsed.form.length) {
    lines.push('curl_setopt($ch, CURLOPT_POSTFIELDS, [');
    parsed.form.forEach(([key, value]) => lines.push('    ' + JSON.stringify(key) + ' => ' + phpString(value) + ','));
    lines.push(']);');
  } else if (parsed.data) {
    lines.push('curl_setopt($ch, CURLOPT_POSTFIELDS, ' + phpString(parsed.data) + ');');
  }
  lines.push('$response = curl_exec($ch);');
  lines.push('curl_close($ch);', '', 'echo $response;');
  return lines.join('\n');
}

function convert(parsed: ParsedCurl, target: Target): string {
  if (target === 'axios') return toAxios(parsed);
  if (target === 'python') return toPython(parsed);
  if (target === 'go') return toGo(parsed);
  if (target === 'php') return toPhp(parsed);
  return toFetch(parsed);
}

/** cURL converter: parses a real cURL command and emits fetch, Axios, Python, Go or PHP (T5). */
export default function CurlConverterPage({ locale }: PageProps) {
  const tool = useTool('curl-converter', { auto: false });
  const c = wsCopy(locale);
  const [target, setTarget] = useState<Target>('fetch');
  const [copied, setCopied] = useState(false);
  const parsed = useMemo(() => parseCurl(tool.text), [tool.text]);
  if (!tool.spec) return <ToolLoading />;

  const active = TARGETS.find((item) => item.id === target) ?? TARGETS[0];
  const output = parsed.error ? '' : convert(parsed, target);
  const errorText = parsed.error === 'url'
    ? uiText(locale, '找不到请求 URL', 'No request URL found')
    : parsed.error === 'empty'
      ? uiText(locale, '粘贴一条 cURL 命令', 'Paste a cURL command')
      : '';
  const copy = async () => {
    if (!output) return;
    const ok = await copyText(output);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportFile = () => {
    if (!output) return;
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), 'request' + active.ext);
  };

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" disabled={!output} onClick={() => void copy()}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!output} onClick={exportFile}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <ToolStatus tone={parsed.error ? 'error' : output ? 'ok' : undefined}>
        {parsed.error ? errorText : output ? parsed.method + ' ' + parsed.url : c.emptyResultBody}
      </ToolStatus>
      <Center wide>
        <Card title={uiText(locale, 'cURL 命令', 'cURL command')}>
          <div style={{ height: 190 }}>
            <CodeEditor value={tool.text} onChange={tool.setText} language="shell" ariaLabel="cURL command" className="ws-code-editor" placeholder={uiText(locale, '粘贴 cURL 命令', 'Paste a cURL command')} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 14px', borderTop: '1px solid var(--edge)' }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-3)' }}>{uiText(locale, '转换为', 'Convert to')}</span>
            <div className="ws-seg" style={{ width: 'auto', flexWrap: 'wrap' }} role="group" aria-label={uiText(locale, '目标语言', 'Target language')}>
              {TARGETS.map((item) => (
                <button key={item.id} type="button" className="ws-seg-btn" data-on={target === item.id} onClick={() => setTarget(item.id)}>{item.label}</button>
              ))}
            </div>
          </div>
        </Card>
        <Card title={c.result} meta={output ? active.label : undefined}>
          {output ? (
            <div className="tk-scroll">
              <pre className="tk-code">{output}</pre>
            </div>
          ) : (
            <div className="tk-empty-hint">{errorText || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
