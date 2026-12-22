import type { CodeLanguage } from '@/components/CodeEditor';

/** Pick a syntax mode for code-like tools from their slug. */
export function codeLanguageForTool(id: string): CodeLanguage | null {
  const s = id.toLowerCase();
  if (s.includes('powershell') || s.includes('pwsh')) return 'powershell';
  if (s.includes('curl') || s.includes('httpie')) return 'shell';
  if (s.includes('json')) return 'json';
  if (s.includes('yaml') || s.includes('yml')) return 'yaml';
  if (s.includes('xml') || s.includes('svg')) return 'xml';
  if (s.includes('html')) return 'html';
  if (s.includes('css')) return 'css';
  if (s.includes('sql')) return 'sql';
  if (s.includes('markdown') || s === 'md') return 'markdown';
  if (s.includes('python')) return 'python';
  if (s.includes('javascript') || s.includes('js-') || s.includes('axios') || s.includes('fetch-generator')) return 'javascript';
  return null;
}
