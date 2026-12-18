type Table = Record<string, number>;

const LENGTH: Table = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, nmi: 1852 };
const WEIGHT: Table = { mg: 0.000001, g: 0.001, kg: 1, t: 1000, oz: 0.0283495, lb: 0.453592, st: 6.35029 };
const AREA: Table = { mm2: 0.000001, cm2: 0.0001, m2: 1, km2: 1000000, ha: 10000, acre: 4046.86, ft2: 0.092903, in2: 0.00064516, mi2: 2589988 };
const VOLUME: Table = { ml: 0.001, l: 1, m3: 1000, tsp: 0.00492892, tbsp: 0.0147868, cup: 0.236588, pt: 0.473176, qt: 0.946353, gal: 3.78541, floz: 0.0295735 };
const SPEED: Table = { mps: 1, kph: 0.277778, mph: 0.44704, kn: 0.514444, fps: 0.3048 };
const BYTES: Table = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4, pb: 1024 ** 5, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 };

export const TABLES: Record<string, Table> = { length: LENGTH, weight: WEIGHT, area: AREA, volume: VOLUME, speed: SPEED, bytes: BYTES };

export function convert(kind: string, value: number, from: string, to: string): number {
  const table = TABLES[kind];
  return (value * table[from]) / table[to];
}

export function temperature(value: number, from: string, to: string): number {
  const celsius = from === 'c' ? value : from === 'f' ? ((value - 32) * 5) / 9 : from === 'k' ? value - 273.15 : value;
  return to === 'c' ? celsius : to === 'f' ? (celsius * 9) / 5 + 32 : to === 'k' ? celsius + 273.15 : celsius;
}

export function allUnits(kind: string, value: number, from: string): string {
  const table = TABLES[kind];
  return Object.keys(table).map((unit) => unit + ': ' + (convert(kind, value, from, unit)).toLocaleString(undefined, { maximumFractionDigits: 6 })).join('\n');
}
