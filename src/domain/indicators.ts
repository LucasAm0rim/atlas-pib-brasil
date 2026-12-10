import type { Measure, SeriesId } from '../data/catalog.ts';
import type { Snapshot, Values } from '../data/schema.ts';

export type Direction = 'up' | 'down' | 'flat';

export interface Streak {
  readonly direction: Direction;
  /** Consecutive quarters, ending at the given index, moving in `direction`. */
  readonly length: number;
}

/** Rates are published with one decimal, so a printed 0,0 is treated as flat. */
export const directionOf = (value: number): Direction =>
  Math.abs(value) < 0.05 ? 'flat' : value > 0 ? 'up' : 'down';

export function streakAt(values: Values, index: number): Streak | null {
  const current = values[index];
  if (current == null) return null;

  const direction = directionOf(current);
  let length = 0;
  for (let i = index; i >= 0; i--) {
    const value = values[i];
    if (value == null || directionOf(value) !== direction) break;
    length++;
  }
  return { direction, length };
}

export interface Episode {
  readonly start: number;
  readonly end: number;
}

/**
 * Technical recessions: two or more consecutive quarters of seasonally
 * adjusted contraction. A mechanical rule, not CODACE's official dating,
 * which weighs other indicators too.
 */
export function technicalRecessions(qoqSa: Values): Episode[] {
  const episodes: Episode[] = [];
  let start = -1;

  qoqSa.forEach((value, index) => {
    const falling = value != null && directionOf(value) === 'down';
    if (falling && start < 0) start = index;
    if (!falling && start >= 0) {
      if (index - start >= 2) episodes.push({ start, end: index - 1 });
      start = -1;
    }
  });
  if (start >= 0 && qoqSa.length - start >= 2) {
    episodes.push({ start, end: qoqSa.length - 1 });
  }
  return episodes;
}

export interface Peak {
  readonly index: number;
  readonly value: number;
}

/** Highest value up to and including `index`; ties keep the most recent one. */
export function peakUntil(values: Values, index: number): Peak | null {
  let peak: Peak | null = null;
  for (let i = 0; i <= index && i < values.length; i++) {
    const value = values[i];
    if (value != null && (peak === null || value >= peak.value)) peak = { index: i, value };
  }
  return peak;
}

export interface Diffusion {
  readonly growing: number;
  readonly total: number;
}

/** How many of `ids` grew at `index`: breadth of the expansion. */
export function diffusionAt(
  snapshot: Snapshot,
  ids: readonly SeriesId[],
  measure: Measure,
  index: number,
): Diffusion {
  let growing = 0;
  let total = 0;
  for (const id of ids) {
    const value = snapshot.series[id][measure][index];
    if (value == null) continue;
    total++;
    if (directionOf(value) === 'up') growing++;
  }
  return { growing, total };
}

export function meanUntil(values: Values, index: number): number | null {
  let sum = 0;
  let count = 0;
  for (let i = 0; i <= index && i < values.length; i++) {
    const value = values[i];
    if (value == null) continue;
    sum += value;
    count++;
  }
  return count === 0 ? null : sum / count;
}

/** GDP at current prices over the four quarters ending at `index`, in R$ millions. */
export function nominalTtm(snapshot: Snapshot, index: number): number | null {
  if (index < 3) return null;
  let sum = 0;
  for (let i = index - 3; i <= index; i++) {
    const value = snapshot.series.gdp.nominal[i];
    if (value == null) return null;
    sum += value;
  }
  return sum;
}
