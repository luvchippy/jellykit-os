export function formatJson(text: string, indent = 2): string {
  return JSON.stringify(JSON.parse(text), null, indent);
}
export const minifyJson = (text: string): string => JSON.stringify(JSON.parse(text));

export function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sortKeys(v)]));
  }
  return value;
}

export function flatten(value: unknown, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) flatten(v, prefix ? prefix + '.' + k : k, out);
  } else out[prefix] = value;
  return out;
}

export function unflatten(flat: Record<string, unknown>): unknown {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.');
    let node: Record<string, unknown> = out;
    parts.forEach((part, i) => {
      if (i === parts.length - 1) node[part] = value;
      else node = (node[part] = (node[part] as Record<string, unknown>) ?? {}) as Record<string, unknown>;
    });
  }
  return out;
}

export function jsonPath(value: unknown, path: string): unknown {
  const parts = path.replace(/^\$/, '').split(/\.|\[(\d+)\]/).filter((p) => p !== '' && p !== undefined);
  let node: unknown = value;
  for (const part of parts) {
    if (node == null) return undefined;
    node = Array.isArray(node) ? node[Number(part)] : (node as Record<string, unknown>)[part];
  }
  return node;
}

export function toTypeScript(value: unknown, name = 'Root'): string {
  const seen = new Set<unknown>();
  const walk = (v: unknown, level: number, key: string): string => {
    const ind = '  '.repeat(level);
    if (v === null) return 'null';
    if (Array.isArray(v)) {
      if (v.length === 0) return 'unknown[]';
      const inner = walk(v[0], level + 1, key + 'Item');
      return inner.includes('\n') ? inner + '[]' : inner + '[]';
    }
    if (typeof v === 'object') {
      if (seen.has(v)) return 'unknown';
      seen.add(v);
      const entries = Object.entries(v as Record<string, unknown>);
      if (entries.length === 0) return 'Record<string, never>';
      const fields = entries.map(([k, val]) => ind + '  ' + (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ': ' + walk(val, level + 1, k) + ';').join('\n');
      return '{\n' + fields + '\n' + ind + '}';
    }
    return typeof v === 'string' ? 'string' : typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'unknown';
  };
  return 'export interface ' + name + ' ' + walk(value, 0, name) + '\n';
}

export function jsonDiff(a: unknown, b: unknown, path = '$'): string[] {
  const out: string[] = [];
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) {
    out.push(path + ': ' + JSON.stringify(a) + ' → ' + JSON.stringify(b));
    return out;
  }
  if (a && typeof a === 'object' && !Array.isArray(a)) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const k of keys) out.push(...jsonDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], path + '.' + k));
    return out;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) out.push(...jsonDiff(a[i], b[i], path + '[' + i + ']'));
    return out;
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) out.push(path + ': ' + JSON.stringify(a) + ' → ' + JSON.stringify(b));
  return out;
}

export function inferSchema(value: unknown, name = 'Root', defs: Record<string, unknown> = {}): unknown {
  if (Array.isArray(value)) {
    const items = value.length ? inferSchema(value[0], name + 'Item', defs) : { type: 'unknown' };
    return { type: 'array', items };
  }
  if (value && typeof value === 'object') {
    const props = Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, inferSchema(v, name + k[0].toUpperCase() + k.slice(1), defs)]));
    return { type: 'object', properties: props, required: Object.keys(props) };
  }
  return { type: typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'string' };
}
