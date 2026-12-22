import type { SeriesId } from '../data/catalog.ts';
import type { Snapshot, Values } from '../data/schema.ts';
import { parseQuarter } from './quarter.ts';

/**
 * Picos e vales dos ciclos brasileiros segundo o Comitê de Datação de Ciclos
 * Econômicos (Codace/FGV), desde o início da série. É a datação oficial: não
 * muda com a revisão dos dados e, ao contrário da regra dos dois trimestres,
 * trata 2014–2016 como uma recessão só.
 */
export const CYCLES = [
  { id: '1997', peak: '1997Q4', trough: '1999Q1' },
  { id: '2001', peak: '2001Q1', trough: '2001Q4' },
  { id: '2002', peak: '2002Q4', trough: '2003Q2' },
  { id: '2008', peak: '2008Q3', trough: '2009Q1' },
  { id: '2014', peak: '2014Q1', trough: '2016Q4' },
  { id: '2019', peak: '2019Q4', trough: '2020Q2' },
] as const;

export type CycleId = (typeof CYCLES)[number]['id'];

/** Trimestres entre duas datas: de 2008Q3 a 2009Q1 são 2. */
const quarterDistance = (from: string, to: string) => {
  const [a, b] = [parseQuarter(from), parseQuarter(to)];
  return (b.year - a.year) * 4 + (b.quarter - a.quarter);
};

export interface Recovery {
  readonly id: CycleId;
  readonly peak: string;
  readonly peakIndex: number;
  /** Nível a cada trimestre desde o pico do ciclo, com o pico igual a 100. */
  readonly path: readonly number[];
  /** Maior perda em relação ao pico, em %, até voltar a ele; zero se não houve queda. */
  readonly depth: number;
  /** Trimestres entre o pico e o ponto mais baixo. */
  readonly depthQuarter: number;
  /** Trimestres até a volta ao nível do pico; zero se não houve queda, `null` se falta voltar. */
  readonly quarters: number | null;
}

/**
 * Trajetória de uma série depois de cada pico datado pelo Codace, até `to`.
 *
 * A volta só conta a partir do vale do ciclo. Sem isso, uma série que ainda subia
 * no início da recessão pareceria recuperada antes de cair, como o consumo das
 * famílias em 2014.
 */
export function recoveries(values: Values, periods: readonly string[], to: number): Recovery[] {
  return CYCLES.flatMap(({ id, peak, trough }) => {
    const peakIndex = periods.indexOf(peak);
    const base = values[peakIndex];
    // O ciclo precisa ter ao menos um trimestre depois do pico.
    if (peakIndex < 0 || peakIndex >= to || base == null) return [];

    const path: number[] = [];
    for (let i = peakIndex; i <= to; i++) {
      const value = values[i];
      if (value == null) return [];
      path.push((value / base) * 100);
    }

    const troughQuarter = quarterDistance(peak, trough);
    const cycle = { id, peak, peakIndex, path };
    const fell = path.slice(0, troughQuarter + 1).some((value) => value < 100);
    if (!fell) return [{ ...cycle, depth: 0, depthQuarter: 0, quarters: 0 }];

    const back = path.findIndex((value, quarter) => quarter >= troughQuarter && value >= 100);
    const quarters = back < 0 ? null : back;
    const until = path.slice(0, quarters === null ? undefined : quarters + 1);
    const lowest = Math.min(...until);
    return [{ ...cycle, depth: lowest - 100, depthQuarter: until.indexOf(lowest), quarters }];
  });
}

export interface PeakGap {
  readonly id: SeriesId;
  /** Distância até o maior nível já registrado, em % (zero ou negativa). */
  readonly gap: number;
  readonly peakIndex: number;
}

/** Distância de cada série até o próprio pico, da maior para a menor. */
export function peakGaps(snapshot: Snapshot, ids: readonly SeriesId[], index: number): PeakGap[] {
  return ids
    .flatMap((id) => {
      const level = snapshot.series[id].level;
      const current = level[index];
      if (current == null) return [];
      let peakIndex = index;
      let highest = current;
      for (let i = index; i >= 0; i--) {
        const value = level[i];
        if (value != null && value > highest) {
          highest = value;
          peakIndex = i;
        }
      }
      return [{ id, gap: (current / highest - 1) * 100, peakIndex }];
    })
    .sort((a, b) => a.gap - b.gap);
}

/**
 * Taxa de investimento: formação bruta de capital fixo sobre o PIB, ambos a preços
 * correntes e somados em quatro trimestres, o que elimina a sazonalidade.
 */
export function investmentRateAt(snapshot: Snapshot, index: number): number | null {
  if (index < 3) return null;
  let investment = 0;
  let gdp = 0;
  for (let i = index - 3; i <= index; i++) {
    const part = snapshot.series.investment.nominal[i];
    const total = snapshot.series.gdp.nominal[i];
    if (part == null || total == null) return null;
    investment += part;
    gdp += total;
  }
  return gdp === 0 ? null : (investment / gdp) * 100;
}

/** Crescimento médio entre dois trimestres, em % ao ano. */
export function annualizedGrowth(values: Values, from: number, to: number): number | null {
  const start = values[from];
  const end = values[to];
  if (start == null || end == null || to <= from) return null;
  return ((end / start) ** (4 / (to - from)) - 1) * 100;
}
