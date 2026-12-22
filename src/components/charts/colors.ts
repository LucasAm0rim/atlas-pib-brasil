import { SERIES, type SeriesId } from '../../data/catalog.ts';
import type { ContributionId } from '../../domain/contributions.ts';
import type { CycleId } from '../../domain/cycles.ts';

/** Converte uma série na cor do tema, como referência a uma variável CSS. */
export function seriesColor(id: SeriesId | ContributionId): string {
  if (id === 'gdp') return 'var(--series-gdp)';
  if (id === 'residual') return 'var(--series-residual)';
  const slot = (SERIES[id] as { slot?: number }).slot;
  return slot ? `var(--series-${slot})` : 'var(--ink-3)';
}

/** Os três ciclos desde 2008 têm cor própria; os anteriores ficam como contexto. */
const CYCLE_SLOT: Partial<Record<CycleId, number>> = { '2008': 1, '2014': 2, '2019': 3 };

export const isMainCycle = (id: CycleId): boolean => CYCLE_SLOT[id] !== undefined;

export function cycleColor(id: CycleId): string {
  const slot = CYCLE_SLOT[id];
  return slot === undefined ? 'var(--ink-3)' : `var(--series-${slot})`;
}
