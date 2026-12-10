/** Quarter key as stored in the snapshot: `2026Q3`. */
export type QuarterKey = string;

export interface Quarter {
  readonly year: number;
  readonly quarter: 1 | 2 | 3 | 4;
}

const PATTERN = /^(\d{4})Q([1-4])$/;

export function parseQuarter(key: QuarterKey): Quarter {
  const match = PATTERN.exec(key);
  if (!match) throw new RangeError(`invalid quarter key: ${key}`);
  return { year: Number(match[1]), quarter: Number(match[2]) as Quarter['quarter'] };
}

export type QuarterStyle = 'compact' | 'short' | 'long';

/**
 * - `compact`: `3T26` (axis ticks, tight cells)
 * - `short`: `3º tri 2026` (labels, tooltips)
 * - `long`: `3º trimestre de 2026` (running text)
 */
export function formatQuarter(key: QuarterKey, style: QuarterStyle = 'short'): string {
  const { year, quarter } = parseQuarter(key);
  switch (style) {
    case 'compact':
      return `${quarter}T${String(year).slice(2)}`;
    case 'short':
      return `${quarter}º tri ${year}`;
    case 'long':
      return `${quarter}º trimestre de ${year}`;
  }
}

/** Same quarter one year earlier, for year-on-year phrasing. */
export const yearAgo = (key: QuarterKey): QuarterKey => {
  const { year, quarter } = parseQuarter(key);
  return `${year - 1}Q${quarter}`;
};
