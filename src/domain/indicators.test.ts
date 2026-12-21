import { describe, expect, it } from 'vitest';
import snapshotJson from '../data/snapshot.json';
import { parseSnapshot } from '../data/schema.ts';
import { makeSnapshot } from '../test/fixtures.ts';
import {
  carryOverAt,
  diffusionAt,
  directionOf,
  meanUntil,
  nominalTtm,
  peakUntil,
  streakAt,
  technicalRecessions,
} from './indicators.ts';

describe('directionOf', () => {
  it('trata como estáveis os valores exibidos como 0,0', () => {
    expect(directionOf(0.04)).toBe('flat');
    expect(directionOf(-0.04)).toBe('flat');
    expect(directionOf(0.1)).toBe('up');
    expect(directionOf(-0.1)).toBe('down');
  });
});

describe('streakAt', () => {
  it('conta trimestres consecutivos na mesma direção', () => {
    const values = [-1, 0.5, 0.3, 0.8, -0.2];
    expect(streakAt(values, 3)).toEqual({ direction: 'up', length: 3 });
    expect(streakAt(values, 4)).toEqual({ direction: 'down', length: 1 });
  });

  it('para nas lacunas', () => {
    expect(streakAt([1, null, 1], 2)).toEqual({ direction: 'up', length: 1 });
    expect(streakAt([1, null], 1)).toBeNull();
  });
});

describe('technicalRecessions', () => {
  it('encontra sequências de duas ou mais quedas', () => {
    const qoq = [1, -0.5, 0.2, -0.1, -2, -0.3, 0.4, -1, -1];
    expect(technicalRecessions(qoq)).toEqual([
      { start: 3, end: 5 },
      { start: 7, end: 8 },
    ]);
  });

  it('ignora quedas isoladas e trimestres estáveis', () => {
    expect(technicalRecessions([-1, 0, -1, 0.5])).toEqual([]);
  });
});

describe('peakUntil', () => {
  it('devolve o máximo mais recente até o índice', () => {
    const level = [100, 105, 103, 105, 110];
    expect(peakUntil(level, 3)).toEqual({ index: 3, value: 105 });
    expect(peakUntil(level, 2)).toEqual({ index: 1, value: 105 });
  });
});

describe('agregados', () => {
  it('mede a difusão nas séries indicadas', () => {
    const snapshot = makeSnapshot(4, {
      agro: { yoy: [1, 1, 1, -2] },
      extractive: { yoy: [1, 1, 1, 0] },
      manufacturing: { yoy: [1, 1, 1, null] },
    });
    expect(
      diffusionAt(snapshot, ['agro', 'extractive', 'manufacturing', 'trade'], 'yoy', 3),
    ).toEqual({
      growing: 1,
      total: 3,
    });
  });

  it('calcula a média sem contar lacunas', () => {
    expect(meanUntil([1, null, 3, 100], 2)).toBe(2);
  });

  it('soma quatro trimestres do PIB nominal', () => {
    const snapshot = makeSnapshot(5, { gdp: { nominal: [1, 2, 3, 4, 5] } });
    expect(nominalTtm(snapshot, 4)).toBe(14);
    expect(nominalTtm(snapshot, 2)).toBeNull();
  });
});

describe('carryOverAt', () => {
  const gdp = { level: [100, 100, 100, 100, 102, 104, 104, 108] };
  const snapshot = makeSnapshot(8, { gdp });

  it('repete o último nível nos trimestres que faltam', () => {
    // 2021 = 102 + 104 + 104 + 104 = 414, contra 400 em 2020
    expect(carryOverAt(snapshot, 5)?.year).toBe(2021);
    expect(carryOverAt(snapshot, 5)?.value).toBeCloseTo(3.5);
  });

  it('no 4º trimestre, refere-se ao ano seguinte', () => {
    // 4 × 108 = 432, contra 102 + 104 + 104 + 108 = 418 em 2021
    expect(carryOverAt(snapshot, 7)?.year).toBe(2022);
    expect(carryOverAt(snapshot, 7)?.value).toBeCloseTo((432 / 418 - 1) * 100);
  });

  it('exige o ano-base completo', () => {
    expect(carryOverAt(snapshot, 2)).toBeNull();
    const gap = makeSnapshot(8, { gdp: { level: [100, null, 100, 100, 102, 104, 104, 108] } });
    expect(carryOverAt(gap, 5)).toBeNull();
  });

  it('com o ano quase fechado, aproxima o crescimento anual oficial do IBGE', () => {
    const real = parseSnapshot(snapshotJson);
    const errors: number[] = [];
    real.periods.forEach((period, index) => {
      const official = real.series.gdp.ytd[index + 1];
      const lastQuarter = real.series.gdp.qoqSa[index + 1];
      const carry = carryOverAt(real, index);
      if (!period.endsWith('Q3') || official == null || lastQuarter == null || !carry) return;
      // Somado ao resultado do 4º trimestre, que pesa um quarto na média anual, o
      // carregamento só difere da taxa oficial pelo ajuste sazonal.
      errors.push(Math.abs(carry.value + lastQuarter / 4 - official));
    });
    expect(errors.length).toBeGreaterThan(25);
    expect(errors.reduce((a, b) => a + b, 0) / errors.length).toBeLessThan(0.2);
    expect(Math.max(...errors)).toBeLessThan(0.5);
  });
});
