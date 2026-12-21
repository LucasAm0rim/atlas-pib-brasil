import { SERIES, type SeriesId } from '../../data/catalog.ts';
import type { ContributionId } from '../../domain/contributions.ts';

/** Converte uma série na cor do tema, como referência a uma variável CSS. */
export function seriesColor(id: SeriesId | ContributionId): string {
  if (id === 'gdp') return 'var(--series-gdp)';
  if (id === 'residual') return 'var(--series-residual)';
  const slot = (SERIES[id] as { slot?: number }).slot;
  return slot ? `var(--series-${slot})` : 'var(--ink-3)';
}
