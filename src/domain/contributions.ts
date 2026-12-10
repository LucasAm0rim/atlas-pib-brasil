import { COMPONENTS, type Perspective, type SeriesId } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';

export type ContributionId = SeriesId | 'residual';

export interface ContributionPart {
  readonly id: ContributionId;
  /** Percentage points of GDP year-on-year growth. */
  readonly value: number;
}

export interface ContributionRow {
  readonly index: number;
  readonly period: string;
  /** GDP year-on-year growth, which the parts add up to. */
  readonly total: number;
  readonly parts: readonly ContributionPart[];
}

/** Imports are a use of supply: their growth subtracts from GDP. */
const SIGN: Partial<Record<SeriesId, -1>> = { imports: -1 };

/**
 * Contribution of each component to GDP year-on-year growth:
 *
 *   cᵢ(t) = sᵢ · wᵢ(t−4) · gᵢ(t)
 *
 * where wᵢ is the component's share of GDP at current prices in the same
 * quarter of the previous year, gᵢ its year-on-year volume growth and sᵢ its
 * sign (−1 for imports). Weighting by the base period's nominal shares mirrors
 * how a chain-linked volume index aggregates, so the parts add up to GDP
 * growth up to a small residual, which is returned explicitly rather than
 * spread across components. On the demand side the residual also carries the
 * change in inventories, which IBGE publishes only at current prices.
 */
export function contributionAt(
  snapshot: Snapshot,
  perspective: Perspective,
  index: number,
): ContributionRow | null {
  const period = snapshot.periods[index];
  const base = snapshot.series.gdp.nominal[index - 4];
  const total = snapshot.series.gdp.yoy[index];
  if (period === undefined || base == null || total == null || base === 0) return null;

  const parts: ContributionPart[] = [];
  for (const id of COMPONENTS[perspective]) {
    const weight = snapshot.series[id].nominal[index - 4];
    const growth = snapshot.series[id].yoy[index];
    // A missing component would silently inflate the residual: skip the quarter instead.
    if (weight == null || growth == null) return null;
    parts.push({ id, value: (SIGN[id] ?? 1) * (weight / base) * growth });
  }

  const explained = parts.reduce((sum, part) => sum + part.value, 0);
  parts.push({ id: 'residual', value: total - explained });

  return { index, period, total, parts };
}

export function contributionRange(
  snapshot: Snapshot,
  perspective: Perspective,
  from: number,
  to: number,
): ContributionRow[] {
  const rows: ContributionRow[] = [];
  for (let index = Math.max(from, 0); index <= to; index++) {
    const row = contributionAt(snapshot, perspective, index);
    if (row) rows.push(row);
  }
  return rows;
}
