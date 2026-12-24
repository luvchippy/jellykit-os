'use client';

import { useState } from 'react';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import powershell from 'highlight.js/lib/languages/powershell';
import json from 'highlight.js/lib/languages/json';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import markdown from 'highlight.js/lib/languages/markdown';
import sql from 'highlight.js/lib/languages/sql';
import yaml from 'highlight.js/lib/languages/yaml';
import python from 'highlight.js/lib/languages/python';
import ini from 'highlight.js/lib/languages/ini';
import plaintext from 'highlight.js/lib/languages/plaintext';
import { Icon } from './icons';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('powershell', powershell);
hljs.registerLanguage('json', json);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('python', python);
hljs.registerLanguage('ini', ini);
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('jsx', javascript);

export function CodeBlock({ code, language = 'bash', title, copyLabel = 'Copy', copiedLabel = 'Copied' }: { code: string; language?: string; title?: string; copyLabel?: string; copiedLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const lang = hljs.getLanguage(language) ? language : 'plaintext';
  const html = hljs.highlight(code, { language: lang }).value;
  const copy = async () => {
    await navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="code-block">
      <div className="code-block-head">
        <span>{title || lang}</span>
        <button type="button" className="code-copy" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={13} />{copied ? copiedLabel : copyLabel}</button>
      </div>
      <pre className="hljs"><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
    </div>
  );
}
