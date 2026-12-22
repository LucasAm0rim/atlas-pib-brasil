import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from '../data/catalog.ts';
import { parseSnapshot } from '../data/schema.ts';
import snapshotJson from '../data/snapshot.json';
import { makeSnapshot, quarters } from '../test/fixtures.ts';
import { annualizedGrowth, investmentRateAt, peakGaps, recoveries, CYCLES } from './cycles.ts';

const real = parseSnapshot(snapshotJson);
const at = (period: string) => real.periods.indexOf(period);

describe('recoveries', () => {
  // Série que começa no pico de 2008: cai, ultrapassa o pico no 4º trimestre e cai de novo.
  const periods = quarters('2008Q3', 7);
  const values = [200, 190, 180, 196, 202, 210, 170];

  it('mede a queda e o tempo até voltar ao pico', () => {
    const [cycle] = recoveries(values, periods, 6);
    expect(cycle?.path.slice(0, 3)).toEqual([100, 95, 90]);
    expect(cycle?.quarters).toBe(4);
    // A queda posterior à volta pertence a outro ciclo.
    expect(cycle?.depth).toBeCloseTo(-10);
  });

  it('indica quando o pico ainda não foi recuperado na data analisada', () => {
    expect(recoveries(values, periods, 3)[0]?.quarters).toBeNull();
    expect(recoveries(values, periods, 0)).toEqual([]);
  });

  it('usa os picos do Codace que estão na série', () => {
    const ids = recoveries(real.series.gdp.level, real.periods, real.periods.length - 1);
    expect(ids.map((cycle) => cycle.id)).toEqual(CYCLES.map((cycle) => cycle.id));
  });

  it('confirma que o PIB levou mais tempo para voltar ao pico de 2014', () => {
    const all = recoveries(real.series.gdp.level, real.periods, real.periods.length - 1);
    const slowest = all.reduce((a, b) => ((a.quarters ?? 999) > (b.quarters ?? 999) ? a : b));
    expect(slowest.id).toBe('2014');
    expect(slowest.quarters).toBeGreaterThan(25);
  });
});

describe('recoveries, casos em que a série e o ciclo se desencontram', () => {
  const periods = quarters('2008Q3', 7);

  it('não conta como volta uma alta anterior ao vale', () => {
    // Sobe no início da recessão, cai no vale (2 trimestres) e volta no 5º.
    const [cycle] = recoveries([100, 101, 95, 96, 98, 100, 103], periods, 6);
    expect(cycle?.quarters).toBe(5);
    expect(cycle?.depthQuarter).toBe(2);
  });

  it('marca zero quando a série não caiu na recessão', () => {
    expect(recoveries([100, 101, 102, 103, 104, 90, 80], periods, 6)[0]).toMatchObject({
      quarters: 0,
      depth: 0,
    });
  });
});

describe('peakGaps', () => {
  it('ordena da maior distância para a menor e guarda o trimestre do pico', () => {
    const snapshot = makeSnapshot(4, {
      agro: { level: [100, 110, 120, 130] },
      trade: { level: [100, 200, 150, 160] },
      finance: { level: [null, null, null, null] },
    });
    expect(peakGaps(snapshot, ['agro', 'trade', 'finance'], 3)).toEqual([
      { id: 'trade', gap: expect.closeTo(-20) as number, peakIndex: 1 },
      { id: 'agro', gap: 0, peakIndex: 3 },
    ]);
  });

  it('olha só para o passado do trimestre analisado', () => {
    for (const { gap, peakIndex } of peakGaps(real, ACTIVITIES, at('2012Q4'))) {
      expect(gap).toBeLessThanOrEqual(0);
      expect(peakIndex).toBeLessThanOrEqual(at('2012Q4'));
    }
  });
});

describe('investmentRateAt', () => {
  it('divide as somas de quatro trimestres', () => {
    const snapshot = makeSnapshot(5, {
      gdp: { nominal: [999, 100, 100, 100, 100] },
      investment: { nominal: [999, 10, 20, 30, 20] },
    });
    expect(investmentRateAt(snapshot, 4)).toBeCloseTo(20);
    expect(investmentRateAt(snapshot, 2)).toBeNull();
  });

  it('fica na faixa conhecida da economia brasileira', () => {
    for (let i = 3; i < real.periods.length; i++) {
      const rate = investmentRateAt(real, i);
      expect(rate).toBeGreaterThan(13);
      expect(rate).toBeLessThan(23);
    }
  });
});

describe('annualizedGrowth', () => {
  it('compõe a taxa por ano', () => {
    // 21% em oito trimestres são 10% ao ano
    expect(annualizedGrowth([100, 0, 0, 0, 0, 0, 0, 0, 121], 0, 8)).toBeCloseTo(10);
    expect(annualizedGrowth([100, 121], 1, 1)).toBeNull();
  });
});
