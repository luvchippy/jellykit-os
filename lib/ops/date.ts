export const DAY = 86400000;

export function parseDate(input: string): Date | null {
  if (!input.trim()) return null;
  const asNumber = Number(input);
  if (Number.isFinite(asNumber) && input.trim() !== '' && !input.includes('-')) {
    return new Date(asNumber > 1e12 ? asNumber : asNumber * 1000);
  }
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function timestampInfo(input: string): string {
  const d = parseDate(input) ?? new Date();
  return ['Unix (s): ' + Math.floor(d.getTime() / 1000), 'Unix (ms): ' + d.getTime(), 'ISO 8601: ' + d.toISOString(), 'UTC: ' + d.toUTCString(), 'Local: ' + d.toLocaleString(), 'Weekday: ' + d.toLocaleDateString(undefined, { weekday: 'long' }), 'Week: ' + isoWeek(d), 'Timezone offset: ' + -d.getTimezoneOffset() / 60 + 'h'].join('\n');
}

export function isoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - start.getTime()) / DAY + 1) / 7);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

export function dateDiff(a: Date, b: Date): string {
  const ms = Math.abs(a.getTime() - b.getTime());
  return ['days: ' + Math.round(ms / DAY), 'weeks: ' + (ms / DAY / 7).toFixed(1), 'months: ' + (ms / DAY / 30.44).toFixed(1), 'years: ' + (ms / DAY / 365.25).toFixed(2), 'hours: ' + Math.round(ms / 3600000), 'minutes: ' + Math.round(ms / 60000)].join('\n');
}

export function age(birth: Date): string {
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();
  if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (months < 0) { years--; months += 12; }
  return years + ' years ' + months + ' months ' + days + ' days';
}

export function workingDays(a: Date, b: Date): number {
  let count = 0;
  const cursor = new Date(Math.min(a.getTime(), b.getTime()));
  const end = new Date(Math.max(a.getTime(), b.getTime()));
  while (cursor <= end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

export function relative(input: string): string {
  const d = parseDate(input);
  if (!d) return '—';
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [[1000, 'second'], [60000, 'minute'], [3600000, 'hour'], [DAY, 'day'], [DAY * 30, 'month'], [DAY * 365, 'year']];
  let unit: Intl.RelativeTimeFormatUnit = 'year';
  let value = diff / (DAY * 365);
  for (const [ms, u] of units) if (abs < ms * 60) { unit = u; value = diff / ms; break; }
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.round(value), unit);
}

export function durationInfo(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return [h + 'h ' + m + 'm ' + s + 's', 'HH:MM:SS = ' + [h, m, s].map((v) => String(v).padStart(2, '0')).join(':'), 'total minutes: ' + (seconds / 60).toFixed(2), 'total hours: ' + (seconds / 3600).toFixed(3)].join('\n');
}
