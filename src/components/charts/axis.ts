import { parseQuarter } from '../../domain/quarter.ts';

/**
 * Índices dos primeiros trimestres que recebem rótulo no eixo do tempo: todos os
 * anos ou, em gráficos estreitos, a cada 2, 4, 5 ou 10 anos.
 */
export function yearTicks(periods: readonly string[], plotWidth: number, minGap = 56): number[] {
  const firsts = periods.flatMap((period, index) =>
    parseQuarter(period).quarter === 1 ? [index] : [],
  );
  if (firsts.length === 0) return [];

  const years = firsts.length;
  const pxPerYear = plotWidth / Math.max(1, periods.length / 4);
  const step = [1, 2, 4, 5, 10].find((s) => s * pxPerYear >= minGap) ?? 10;

  return firsts.filter((index) => {
    const year = parseQuarter(periods[index] ?? '').year;
    return years <= 1 || year % step === 0;
  });
}
