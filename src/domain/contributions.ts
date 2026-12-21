import { COMPONENTS, type Perspective, type SeriesId } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';

export type ContributionId = SeriesId | 'residual';

export interface ContributionPart {
  readonly id: ContributionId;
  /** Pontos percentuais do crescimento interanual do PIB. */
  readonly value: number;
}

export interface ContributionRow {
  readonly index: number;
  readonly period: string;
  /** Crescimento interanual do PIB, que é a soma das partes. */
  readonly total: number;
  readonly parts: readonly ContributionPart[];
}

/** Importações não são produção nacional: seu crescimento é descontado do PIB. */
const SIGN: Partial<Record<SeriesId, -1>> = { imports: -1 };

/**
 * Contribuição de cada componente para o crescimento interanual do PIB:
 *
 *   cᵢ(t) = sᵢ · wᵢ(t−4) · gᵢ(t)
 *
 * em que wᵢ é a participação do componente no PIB a preços correntes no mesmo
 * trimestre do ano anterior, gᵢ é seu crescimento interanual em volume e sᵢ é
 * seu sinal (−1 para importações). Ponderar pelas participações nominais do
 * período-base aproxima a agregação de um índice de volume encadeado. A soma
 * das partes difere do PIB por um resíduo pequeno, exibido em vez de
 * redistribuído. Na demanda, o resíduo também contém a variação de estoques,
 * que o IBGE divulga só a preços correntes.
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
    // Um componente ausente inflaria o resíduo sem aviso; melhor pular o trimestre.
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
