'use client';

import { useEffect, useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { githubDark, githubLight } from '@uiw/codemirror-theme-github';
import { json } from '@codemirror/lang-json';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { sql } from '@codemirror/lang-sql';
import { xml } from '@codemirror/lang-xml';
import { markdown } from '@codemirror/lang-markdown';
import { yaml } from '@codemirror/lang-yaml';
import { python } from '@codemirror/lang-python';
import { StreamLanguage } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import type { Extension } from '@codemirror/state';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { powerShell } from '@codemirror/legacy-modes/mode/powershell';
import { plantumlLanguage } from '@/lib/plantuml-mode';

export type CodeLanguage = 'json' | 'javascript' | 'html' | 'css' | 'sql' | 'xml' | 'markdown' | 'yaml' | 'python' | 'shell' | 'powershell' | 'plantuml' | 'text';

function languageExtension(language: CodeLanguage) {
  switch (language) {
    case 'json': return [json()];
    case 'javascript': return [javascript({ jsx: true, typescript: true })];
    case 'html': return [html()];
    case 'css': return [css()];
    case 'sql': return [sql()];
    case 'xml': return [xml()];
    case 'markdown': return [markdown()];
    case 'yaml': return [yaml()];
    case 'python': return [python()];
    case 'shell': return [StreamLanguage.define(shell)];
    case 'powershell': return [StreamLanguage.define(powerShell)];
    case 'plantuml': return [StreamLanguage.define(plantumlLanguage)];
    default: return [];
  }
}

/**
 * GitHub-style code editor (CodeMirror 6, MIT) with line numbers, bracket
 * matching, auto-indent and syntax colouring. Uses the open-source GitHub
 * light/dark themes and follows the site's theme attribute live.
 */
export function CodeEditor({
  value,
  onChange,
  language = 'text',
  readOnly = false,
  placeholder,
  ariaLabel,
  className = '',
  wrap = false,
}: {
  value: string;
  onChange?: (value: string) => void;
  language?: CodeLanguage;
  readOnly?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  wrap?: boolean;
}) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.dataset.theme === 'dark');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const extensions = useMemo(() => {
    const list: Extension[] = [...languageExtension(language)];
    if (wrap) list.push(EditorView.lineWrapping);
    return list;
  }, [language, wrap]);

  return (
    <div className={'code-editor ' + className}>
      <CodeMirror
        value={value}
        height="100%"
        theme={dark ? githubDark : githubLight}
        extensions={extensions}
        readOnly={readOnly}
        editable={!readOnly}
        placeholder={placeholder}
        aria-label={ariaLabel}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: !readOnly,
          highlightActiveLineGutter: !readOnly,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: !readOnly,
          indentOnInput: true,
          tabSize: 2,
        }}
        onChange={(next) => onChange?.(next)}
      />
    </div>
  );
}
