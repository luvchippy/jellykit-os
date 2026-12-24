import type { Locale } from '@/lib/i18n';

/** English source → translated text for one locale. */
export interface ToolboxDictionary {
  exact: Record<string, string>;
  /** [English template with {0}/{1} placeholders, translated template] */
  patterns?: string[][];
}

interface PatternEntry { re: RegExp; tpl: string; }

export interface CompiledToolboxDictionary {
  exact: Map<string, string>;
  byWord: Map<string, PatternEntry[]>;
  fallback: PatternEntry[];
}

const loaders: Record<string, () => Promise<{ default: ToolboxDictionary }>> = {
  zh: () => import('./zh.json'),
  ja: () => import('./ja.json'),
  ko: () => import('./ko.json'),
  ru: () => import('./ru.json'),
};

/** Loads the dictionary for a locale (English is the source, so it needs none). */
export async function loadToolboxDictionary(locale: Locale): Promise<ToolboxDictionary | null> {
  if (locale === 'en') return null;
  const loader = loaders[locale.slice(0, 2)];
  if (!loader) return null;
  try {
    const mod = await loader();
    return (mod.default ?? (mod as unknown as ToolboxDictionary)) || null;
  } catch {
    return null;
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compilePattern(template: string, translation: string): PatternEntry | null {
  const parts = template.split(/(\{[0-9]+\})/g).filter((part) => part !== '');
  let source = '^';
  for (const part of parts) {
    source += /^\{[0-9]+\}$/.test(part) ? '(.+?)' : escapeRegExp(part);
  }
  source += '$';
  try {
    return { re: new RegExp(source), tpl: translation };
  } catch {
    return null;
  }
}

export function compileToolboxDictionary(dict: ToolboxDictionary): CompiledToolboxDictionary {
  const exact = new Map<string, string>();
  for (const [key, value] of Object.entries(dict.exact || {})) {
    if (typeof value === 'string' && value && value !== key) exact.set(key, value);
  }
  const byWord = new Map<string, PatternEntry[]>();
  const fallback: PatternEntry[] = [];
  for (const item of dict.patterns || []) {
    if (!Array.isArray(item) || item.length < 2) continue;
    const [source, target] = item;
    if (typeof source !== 'string' || typeof target !== 'string' || !target || target === source) continue;
    const entry = compilePattern(source, target);
    if (!entry) continue;
    const words = source.match(/[A-Za-z][A-Za-z'-]*/g) || [];
    const key = words.slice().sort((a, b) => b.length - a.length)[0];
    if (key) {
      const list = byWord.get(key.toLowerCase()) ?? [];
      list.push(entry);
      byWord.set(key.toLowerCase(), list);
    } else {
      fallback.push(entry);
    }
  }
  return { exact, byWord, fallback };
}

function applyTranslation(template: string, match: RegExpExecArray): string {
  return template.replace(/\{(\d+)\}/g, (_m, n: string) => match[Number(n) + 1] ?? '');
}

function translateCore(text: string, dict: CompiledToolboxDictionary): string | null {
  const direct = dict.exact.get(text);
  if (direct !== undefined) return direct;
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) || [];
  const tried = new Set<PatternEntry>();
  for (const word of words) {
    const list = dict.byWord.get(word.toLowerCase());
    if (!list) continue;
    for (const entry of list) {
      if (tried.has(entry)) continue;
      tried.add(entry);
      const match = entry.re.exec(text);
      if (match) return applyTranslation(entry.tpl, match);
    }
  }
  for (const entry of dict.fallback) {
    const match = entry.re.exec(text);
    if (match) return applyTranslation(entry.tpl, match);
  }
  return null;
}

/** Translates one text node value, keeping its leading/trailing whitespace. */
export function translateToolboxText(raw: string, dict: CompiledToolboxDictionary): string {
  if (!raw) return raw;
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
  if (!match) return raw;
  const lead = match[1];
  const core = match[2];
  const tail = match[3];
  if (!core) return raw;
  const normalized = core.replace(/\s+/g, ' ').trim();
  if (!normalized || !/[A-Za-z]/.test(normalized)) return raw;
  const translated = translateCore(normalized, dict);
  return translated === null ? raw : lead + translated + tail;
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'label', 'aria-valuetext', 'aria-description'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'TEMPLATE', 'CANVAS']);

function isInsideSkipped(element: Element | null, root: HTMLElement): boolean {
  const allowed = Boolean(element && element.closest('[data-allow-i18n]'));
  let node: Element | null = element;
  while (node && node !== root.parentElement) {
    if (SKIP_TAGS.has(node.tagName) && !allowed) return true;
    if (node.hasAttribute('data-no-i18n') || node.getAttribute('translate') === 'no') return true;
    if (node instanceof HTMLElement && node.isContentEditable) return true;
    if (node.namespaceURI === 'http://www.w3.org/2000/svg') return true;
    if (node.classList && (node.classList.contains('cm-editor') || node.classList.contains('katex') || node.classList.contains('hljs') || node.classList.contains('prose'))) return true;
    if (node.getAttribute('data-testid') === 'markdown-preview-pane') return true;
    node = node.parentElement;
  }
  return false;
}

function translateAttributes(element: Element, dict: CompiledToolboxDictionary): void {
  for (const name of ATTRS) {
    const value = element.getAttribute(name);
    if (!value) continue;
    const next = translateToolboxText(value, dict);
    if (next !== value) element.setAttribute(name, next);
  }
}

function walkNode(node: Node, dict: CompiledToolboxDictionary, root: HTMLElement): void {
  if (node.nodeType === Node.TEXT_NODE) {
    if (isInsideSkipped(node.parentElement, root)) return;
    const textNode = node as Text;
    const current = textNode.nodeValue || '';
    const next = translateToolboxText(current, dict);
    if (next !== current) textNode.nodeValue = next;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const element = node as Element;
  if (isInsideSkipped(element, root)) {
    // A skipped subtree (code/pre) may still hold an explicit data-allow-i18n element.
    for (const allowed of Array.from(element.querySelectorAll('[data-allow-i18n]'))) {
      for (let child = allowed.firstChild; child; child = child.nextSibling) walkNode(child, dict, root);
    }
    return;
  }
  translateAttributes(element, dict);
  for (let child = element.firstChild; child; child = child.nextSibling) walkNode(child, dict, root);
}

/**
 * Translates the rendered tool UI (text nodes and user-facing attributes)
 * and keeps following React updates. Returns a cleanup function.
 */
export function observeToolbox(root: HTMLElement, dict: CompiledToolboxDictionary): () => void {
  translateAttributes(root, dict);
  for (let child = root.firstChild; child; child = child.nextSibling) walkNode(child, dict, root);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const target = mutation.target as Text;
        if (!target.parentElement || isInsideSkipped(target.parentElement, root)) continue;
        const current = target.nodeValue || '';
        const next = translateToolboxText(current, dict);
        if (next !== current) target.nodeValue = next;
      } else if (mutation.type === 'childList') {
        for (const added of Array.from(mutation.addedNodes)) walkNode(added, dict, root);
      } else if (mutation.type === 'attributes') {
        if (mutation.target instanceof Element && !isInsideSkipped(mutation.target, root)) translateAttributes(mutation.target, dict);
      }
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  return () => observer.disconnect();
}
