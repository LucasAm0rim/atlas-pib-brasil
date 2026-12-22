/**
 * Títulos e textos das seções de ciclos, distância do pico e investimento. Seguem a
 * regra de narrative.ts: toda frase é calculada a partir do snapshot.
 */
import { SERIES, type SeriesId } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { formatPercent } from '../lib/format.ts';
import { annualizedGrowth, investmentRateAt, type PeakGap, type Recovery } from './cycles.ts';
import { formatQuarter, parseQuarter } from './quarter.ts';

const percent = (value: number) => formatPercent(Math.abs(value));
const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase('pt-BR') + text.slice(1);
const upperFirst = (text: string) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
const plural = (id: SeriesId) => SERIES[id].article.endsWith('s');
/** "o PIB", "a construção"; siglas mantêm a caixa. */
const nameOf = (id: SeriesId) =>
  `${SERIES[id].article} ${id === 'gdp' ? 'PIB' : lowerFirst(SERIES[id].label)}`;
const quartersText = (n: number) => `${n} ${n === 1 ? 'trimestre' : 'trimestres'}`;
const yearOf = (period: string) => parseQuarter(period).year;

export interface Reading {
  readonly title: string;
  readonly text: string;
}

export function recoveryReading(
  id: SeriesId,
  cycles: readonly Recovery[],
  periods: readonly string[],
): Reading | null {
  const latest = cycles.at(-1);
  if (!latest) return null;
  const took = plural(id) ? 'levaram' : 'levou';
  const is = plural(id) ? 'estão' : 'está';

  const open = cycles.filter((cycle) => cycle.quarters === null);
  // Entre os ciclos ainda abertos, o mais antigo é o que espera há mais tempo.
  const pending = open[0];
  const closed = cycles.filter(
    (cycle): cycle is Recovery & { quarters: number } =>
      cycle.quarters !== null && cycle.quarters > 0,
  );
  const slowest = [...closed].sort((a, b) => b.quarters - a.quarters)[0];

  let title: string;
  if (pending) {
    title = `${upperFirst(nameOf(id))} ainda não ${plural(id) ? 'voltaram' : 'voltou'} ao nível de ${yearOf(pending.peak)}`;
  } else if (slowest) {
    title = `${upperFirst(nameOf(id))} ${took} ${quartersText(slowest.quarters)} para voltar ao pico de ${yearOf(slowest.peak)}`;
  } else {
    return null;
  }

  const sentences: string[] = [];
  if (pending) {
    const last = pending.path.at(-1) ?? 100;
    sentences.push(
      `Depois de ${quartersText(pending.path.length - 1)}, ${is} ${percent(last - 100)} abaixo do nível do ${formatQuarter(pending.peak, 'long')}.`,
    );
  }
  const others = closed.filter((cycle) => pending !== undefined || cycle !== slowest).slice(-2);
  if (others.length) {
    const parts = others.map((cycle, i) =>
      i === 0
        ? `depois do pico de ${yearOf(cycle.peak)}, a volta levou ${quartersText(cycle.quarters)}`
        : `depois do de ${yearOf(cycle.peak)}, ${cycle.quarters}`,
    );
    sentences.push(`${upperFirst(parts.join('; '))}.`);
  }
  const deepest = cycles.reduce((a, b) => (b.depth < a.depth ? b : a));
  const when = periods[deepest.peakIndex + deepest.depthQuarter];
  if (deepest.depth < 0 && when !== undefined) {
    sentences.push(
      `A maior perda em relação a um desses picos foi de ${percent(deepest.depth)}, no ${formatQuarter(when, 'long')}.`,
    );
  }
  return { title, text: sentences.join(' ') };
}

/** Menos que isso é oscilação de curto prazo, e não um pico perdido. */
const NEAR_PEAK = -2;

export function peakGapReading(
  snapshot: Snapshot,
  gaps: readonly PeakGap[],
  noun: string,
): Reading | null {
  const worst = gaps[0];
  if (!worst) return null;
  const near = gaps.filter((item) => item.gap > NEAR_PEAK).length;
  const title = `${near} de ${gaps.length} ${noun} estão no pico ou a menos de 2% dele`;
  const far = gaps.filter((item) => item.gap <= NEAR_PEAK).slice(0, 2);
  if (!far.length) return { title, text: 'Nenhuma está longe do maior nível da própria série.' };

  const parts = far.map(
    (item) =>
      `${nameOf(item.id)} ${plural(item.id) ? 'estão' : 'está'} ${percent(item.gap)} abaixo do ${formatQuarter(
        snapshot.periods[item.peakIndex] ?? '',
        'long',
      )}`,
  );
  return { title, text: `${upperFirst(parts.join('; '))}.` };
}

export function investmentReading(snapshot: Snapshot, index: number): Reading | null {
  const current = investmentRateAt(snapshot, index);
  if (current === null) return null;
  let peak = { index, rate: current };
  for (let i = 0; i <= index; i++) {
    const rate = investmentRateAt(snapshot, i);
    if (rate !== null && rate > peak.rate) peak = { index: i, rate };
  }
  const title = `O país investe ${formatPercent(current)} do PIB`;
  if (peak.index === index) {
    return { title, text: 'É a maior taxa da série, em quatro trimestres.' };
  }
  const level = snapshot.series.investment.level;
  const growth = annualizedGrowth(level, peak.index, index);
  const pace =
    growth === null || index - peak.index < 8
      ? ''
      : ` Desde então, o volume investido ${growth < 0 ? 'encolheu' : 'cresceu'} ${percent(growth)} ao ano.`;
  return {
    title,
    text: `O máximo foi de ${formatPercent(peak.rate)}, nos quatro trimestres até o ${formatQuarter(
      snapshot.periods[peak.index] ?? '',
      'long',
    )}.${pace}`,
  };
}
