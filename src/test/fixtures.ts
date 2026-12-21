import { SERIES_IDS, type SeriesId } from '../data/catalog.ts';
import type { SeriesValues, Snapshot } from '../data/schema.ts';

type Partial2<T> = { readonly [K in keyof T]?: T[K] };

export function quarters(from: string, count: number): string[] {
  let year = Number(from.slice(0, 4));
  let quarter = Number(from.slice(5));
  return Array.from({ length: count }, () => {
    const key = `${year}Q${quarter}`;
    quarter = quarter === 4 ? 1 : quarter + 1;
    if (quarter === 1) year++;
    return key;
  });
}

/**
 * Monta um snapshot válido com `length` trimestres em que todo valor é `fill`;
 * cada teste sobrescreve só o que lhe interessa.
 */
export function makeSnapshot(
  length: number,
  overrides: Partial2<Record<SeriesId, Partial2<SeriesValues>>> = {},
  fill = 1,
): Snapshot {
  const constant = () => Array.from({ length }, () => fill);
  const series = Object.fromEntries(
    SERIES_IDS.map((id) => [
      id,
      {
        qoqSa: constant(),
        yoy: constant(),
        ttm: constant(),
        ytd: constant(),
        level: Array.from({ length }, (_, i) => 100 + i),
        nominal: constant(),
        ...overrides[id],
      },
    ]),
  ) as unknown as Snapshot['series'];

  return {
    meta: { source: 'test', tables: [], fetchedAt: '2026-01-01T00:00:00.000Z' },
    periods: quarters('2020Q1', length),
    series,
  };
}
