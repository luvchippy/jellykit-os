export const pct = (part: number, whole: number): string => (whole === 0 ? '0' : ((part / whole) * 100).toFixed(2)) + '%';
export const pctOf = (p: number, v: number): number => (p / 100) * v;
export const pctChange = (a: number, b: number): string => (a === 0 ? '—' : (((b - a) / Math.abs(a)) * 100).toFixed(2) + '%');

export function loanPayment(principal: number, annualRate: number, years: number): { monthly: number; total: number; interest: number } {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  const monthly = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  return { monthly, total: monthly * n, interest: monthly * n - principal };
}

export function compound(principal: number, annualRate: number, years: number, times = 12): { amount: number; interest: number } {
  const amount = principal * Math.pow(1 + annualRate / 100 / times, times * years);
  return { amount, interest: amount - principal };
}

export function simpleInterest(principal: number, annualRate: number, years: number): number {
  return (principal * annualRate * years) / 100;
}

export function cagr(start: number, end: number, years: number): number {
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

export function sip(monthly: number, annualRate: number, years: number): { invested: number; value: number; gain: number } {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  const value = r === 0 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  const invested = monthly * n;
  return { invested, value, gain: value - invested };
}

export function inflation(amount: number, rate: number, years: number): { future: number; purchasing: number } {
  const factor = Math.pow(1 + rate / 100, years);
  return { future: amount * factor, purchasing: amount / factor };
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcd(a, b);
export const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export function quadratic(a: number, b: number, c: number): string {
  const d = b * b - 4 * a * c;
  if (d < 0) return 'No real roots (discriminant ' + d + ')';
  const r1 = (-b + Math.sqrt(d)) / (2 * a);
  const r2 = (-b - Math.sqrt(d)) / (2 * a);
  return 'x₁ = ' + r1 + '\nx₂ = ' + r2 + '\ndiscriminant = ' + d;
}

export function stats(values: number[]): string {
  const n = values.length;
  if (!n) return 'no data';
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((s, v) => s + v, 0);
  const mean = sum / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const sd = Math.sqrt(variance);
  const p = (q: number) => sorted[Math.min(n - 1, Math.max(0, Math.round((q / 100) * (n - 1))))];
  return ['count: ' + n, 'sum: ' + sum, 'mean: ' + mean.toFixed(4), 'median: ' + median, 'min: ' + sorted[0], 'max: ' + sorted[n - 1], 'std dev: ' + sd.toFixed(4), 'p25: ' + p(25), 'p75: ' + p(75), 'p90: ' + p(90)].join('\n');
}

export function numberToWords(n: number): string {
  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const under1000 = (v: number): string => {
    if (v < 20) return ones[v];
    if (v < 100) return tens[Math.floor(v / 10)] + (v % 10 ? '-' + ones[v % 10] : '');
    return ones[Math.floor(v / 100)] + ' hundred' + (v % 100 ? ' and ' + under1000(v % 100) : '');
  };
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return 'zero';
  const negative = n < 0;
  let v = Math.abs(Math.trunc(n));
  const scales = ['', ' thousand', ' million', ' billion', ' trillion'];
  const parts: string[] = [];
  let i = 0;
  while (v > 0) {
    const chunk = v % 1000;
    if (chunk) parts.unshift(under1000(chunk) + scales[i]);
    v = Math.floor(v / 1000);
    i++;
  }
  return (negative ? 'minus ' : '') + parts.join(' ');
}

export const roman = (n: number): string => {
  const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let v = Math.max(1, Math.min(3999, Math.trunc(n)));
  let out = '';
  for (const [value, sym] of map) while (v >= value) { out += sym; v -= value; }
  return out;
};

export const baseConvert = (value: string, from: number, to: number): string => (parseInt(value, from) || 0).toString(to).toUpperCase();
