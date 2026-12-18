export function ipToInt(ip: string): number {
  return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}
export const intToIp = (int: number): string => [24, 16, 8, 0].map((shift) => (int >>> shift) & 255).join('.');

export function cidr(ip: string, prefix: number): string {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const net = ipToInt(ip) & mask;
  const broadcast = net | (~mask >>> 0);
  const size = Math.pow(2, 32 - prefix);
  return ['Network: ' + intToIp(net) + '/' + prefix, 'Netmask: ' + intToIp(mask), 'Broadcast: ' + intToIp(broadcast), 'First host: ' + intToIp(size > 2 ? net + 1 : net), 'Last host: ' + intToIp(size > 2 ? broadcast - 1 : broadcast), 'Usable hosts: ' + Math.max(0, size - 2), 'Total addresses: ' + size, 'Wildcard: ' + intToIp(~mask >>> 0)].join('\n');
}

export function splitCidr(ip: string, prefix: number, newPrefix: number): string {
  if (newPrefix <= prefix) return 'New prefix must be longer';
  const count = Math.pow(2, newPrefix - prefix);
  const mask = (0xffffffff << (32 - newPrefix)) >>> 0;
  const base = ipToInt(ip) & ((0xffffffff << (32 - prefix)) >>> 0);
  const step = Math.pow(2, 32 - newPrefix);
  return Array.from({ length: Math.min(count, 1024) }, (_, i) => intToIp((base + i * step) >>> 0) + '/' + newPrefix).join('\n');
}

export function chmod(mode: string): string {
  const octal = mode.replace(/^0?/, '');
  if (!/^[0-7]{3,4}$/.test(octal)) return 'Enter an octal mode such as 755 or 0644';
  const digits = octal.slice(-3).split('').map(Number);
  const flags = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
  const symbolic = digits.map((d) => flags[d]).join('');
  const special = octal.length === 4 ? ['setuid', 'setgid', 'sticky'][Number(octal[0]) - 0 > 0 ? 0 : 0] : '';
  return ['octal: ' + octal, 'symbolic: ' + symbolic, special ? 'special: ' + special : ''].filter(Boolean).join('\n');
}

export const MIME: Record<string, string> = { json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', ts: 'text/typescript', css: 'text/css', html: 'text/html', htm: 'text/html', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', pdf: 'application/pdf', zip: 'application/zip', gz: 'application/gzip', tar: 'application/x-tar', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', xml: 'application/xml', yaml: 'application/yaml', yml: 'application/yaml', wasm: 'application/wasm' };

export function queryParse(input: string): string {
  const query = input.includes('?') ? input.split('?')[1] : input;
  return JSON.stringify(Object.fromEntries(new URLSearchParams(query)), null, 2);
}

export function queryBuild(input: string): string {
  const data = JSON.parse(input) as Record<string, string>;
  return new URLSearchParams(data).toString();
}

export function urlInfo(input: string): string {
  const u = new URL(input);
  return ['protocol: ' + u.protocol, 'host: ' + u.host, 'hostname: ' + u.hostname, 'port: ' + (u.port || '(default)'), 'pathname: ' + u.pathname, 'search: ' + u.search, 'hash: ' + u.hash, '', 'params:', ...Object.entries(Object.fromEntries(u.searchParams)).map(([k, v]) => '  ' + k + ' = ' + v)].join('\n');
}

export function utmBuild(input: string, source: string, medium: string, campaign: string): string {
  const url = new URL(input);
  if (source) url.searchParams.set('utm_source', source);
  if (medium) url.searchParams.set('utm_medium', medium);
  if (campaign) url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}

export const utmClean = (input: string): string => {
  const url = new URL(input);
  [...url.searchParams.keys()].filter((k) => k.startsWith('utm_') || k === 'gclid' || k === 'fbclid').forEach((k) => url.searchParams.delete(k));
  return url.toString();
};

export function semverParse(version: string): string {
  const m = version.trim().match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) return 'Not a valid semver string';
  return ['major: ' + m[1], 'minor: ' + m[2], 'patch: ' + m[3], 'prerelease: ' + (m[4] ?? '—'), 'build: ' + (m[5] ?? '—')].join('\n');
}

export function semverBump(version: string, kind: string): string {
  const m = version.trim().match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return 'Not a valid semver string';
  let [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (kind === 'major') { major++; minor = 0; patch = 0; }
  else if (kind === 'minor') { minor++; patch = 0; }
  else patch++;
  return major + '.' + minor + '.' + patch;
}

export function gitignore(stack: string): string {
  const common: Record<string, string[]> = {
    node: ['node_modules/', '.next/', 'out/', 'dist/', 'build/', '.env', '.env.local', '*.log', '.DS_Store', 'coverage/', '.turbo/'],
    python: ['__pycache__/', '*.pyc', '.venv/', 'venv/', '.env', '*.egg-info/', '.pytest_cache/', 'dist/', 'build/'],
    rust: ['target/', 'Cargo.lock', '*.rs.bk'],
    go: ['bin/', 'pkg/', '*.test', '*.out'],
    java: ['target/', '*.class', '.gradle/', 'build/'],
    macos: ['.DS_Store', '.AppleDouble', '.LSOverride'],
    vscode: ['.vscode/*', '!.vscode/settings.json', '!.vscode/extensions.json'],
    jetbrains: ['.idea/', '*.iml', '*.ipr', '*.iws'],
  };
  const keys = stack.split(',').map((s) => s.trim()).filter(Boolean);
  return ['# Generated by jellykit-os'].concat(...keys.map((k) => ['', '# ' + k, ...(common[k] ?? ['# unknown stack: ' + k])])).join('\n');
}

export const HTTP_STATUS: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 418: "I'm a teapot", 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };

export const statusInfo = (code: number): string => code + ' ' + (HTTP_STATUS[code] ?? 'Unknown') + (code < 300 ? ' · success' : code < 400 ? ' · redirection' : code < 500 ? ' · client error' : ' · server error');
