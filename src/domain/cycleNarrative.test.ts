import { describe, expect, it } from 'vitest';
import { ACTIVITIES, COMPONENTS, CYCLE_SERIES } from '../data/catalog.ts';
import { parseSnapshot } from '../data/schema.ts';
import snapshotJson from '../data/snapshot.json';
import { investmentReading, peakGapReading, recoveryReading } from './cycleNarrative.ts';
import { peakGaps, recoveries } from './cycles.ts';

const real = parseSnapshot(snapshotJson);
const at = (period: string) => real.periods.indexOf(period);
const recovery = (id: (typeof CYCLE_SERIES)[number], period: string) =>
  recoveryReading(id, recoveries(real.series[id].level, real.periods, at(period)), real.periods);

describe('textos dos ciclos', () => {
  it('reconhece o pico ainda não recuperado', () => {
    expect(recovery('gdp', '2019Q4')?.title).toBe('O PIB ainda não voltou ao nível de 2014');
  });

  it('informa quanto tempo a volta levou', () => {
    expect(recovery('gdp', '2024Q4')?.title).toMatch(
      /^O PIB levou \d+ trimestres para voltar ao pico de 2014$/,
    );
  });

  it('concorda com séries no plural', () => {
    expect(recovery('manufacturing', '2024Q4')?.title).toBe(
      'As indústrias de transformação ainda não voltaram ao nível de 2008',
    );
  });

  it('produz frases completas em todos os trimestres e séries', () => {
    real.periods.forEach((_, index) => {
      const texts = [
        ...CYCLE_SERIES.map((id) =>
          recoveryReading(id, recoveries(real.series[id].level, real.periods, index), real.periods),
        ),
        peakGapReading(real, peakGaps(real, ACTIVITIES, index), 'atividades'),
        peakGapReading(real, peakGaps(real, COMPONENTS.demand, index), 'componentes'),
        investmentReading(real, index),
      ];
      for (const reading of texts) {
        if (!reading) continue;
        expect(`${reading.title} ${reading.text}`).not.toMatch(/undefined|NaN|null|−| {2}/);
        expect(reading.text).toMatch(/\.$/);
      }
    });
  });
});
