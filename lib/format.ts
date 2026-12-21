export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) { value /= 1024; i++; }
  return value.toFixed(decimals) + ' ' + units[i];
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Facade sentence appended to (almost) every catalogue description. Showing it on every card
    makes every card read the same, so cards use the leading sentence only. */
const BOILERPLATE = [
  ' Free, no sign-up, runs in your browser, so your files never leave your device.',
  ' Free, no sign-up, runs in your browser and nothing is sent to a server.',
  ' 免费、无需注册，在浏览器中运行，文件不会离开你的设备。',
  ' 免费、无需注册，在浏览器中运行，数据不会发送到服务器。',
];

export function shortDesc(desc: string): string {
  for (const tail of BOILERPLATE) {
    if (desc.endsWith(tail)) return desc.slice(0, -tail.length).trim();
  }
  return desc;
}
