import type { Measure, SeriesId } from '../data/catalog.ts';
import type { Snapshot, Values } from '../data/schema.ts';
import { parseQuarter } from './quarter.ts';

export type Direction = 'up' | 'down' | 'flat';

export interface Streak {
  readonly direction: Direction;
  /** Trimestres consecutivos, até o índice dado, que se movem em `direction`. */
  readonly length: number;
}

/** As taxas são divulgadas com uma casa, então o que aparece como 0,0 é estável. */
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
 * Recessões técnicas: dois ou mais trimestres seguidos de queda com ajuste
 * sazonal. É uma regra mecânica, e não a datação oficial do CODACE, que também
 * considera outros indicadores.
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

/** Maior valor até `index`, inclusive; em caso de empate, vale o mais recente. */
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

/** Quantas séries de `ids` cresceram em `index`: a difusão do crescimento. */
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

/** PIB a preços correntes nos quatro trimestres até `index`, em R$ milhões. */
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

export interface CarryOver {
  /** Ano a que o carregamento se refere. */
  readonly year: number;
  /** Crescimento anual, em %, se o PIB ficar parado no nível do trimestre analisado. */
  readonly value: number;
}

/**
 * Carregamento estatístico: quanto o PIB cresceria no ano se os trimestres que
 * faltam repetissem o nível atual, com ajuste sazonal.
 *
 * Do 1º ao 3º trimestre, refere-se ao próprio ano. No 4º, ao ano seguinte. Compara
 * médias anuais do índice, por isso pode diferir um pouco da taxa oficial, que
 * usa a série sem ajuste.
 */
export function carryOverAt(snapshot: Snapshot, index: number): CarryOver | null {
  const period = snapshot.periods[index];
  const current = snapshot.series.gdp.level[index];
  if (period === undefined || current == null) return null;

  const { year, quarter } = parseQuarter(period);
  const elapsed = quarter === 4 ? 0 : quarter;
  const start = index - elapsed - 3; // 1º trimestre do ano-base
  if (start < 0) return null;

  const levels = snapshot.series.gdp.level.slice(start, index + 1);
  if (levels.some((value) => value == null)) return null;
  const sum = (values: Values) => values.reduce<number>((total, value) => total + (value ?? 0), 0);

  const base = sum(levels.slice(0, 4));
  const projected = sum(levels.slice(4)) + current * (4 - elapsed);
  return { year: quarter === 4 ? year + 1 : year, value: (projected / base - 1) * 100 };
}
