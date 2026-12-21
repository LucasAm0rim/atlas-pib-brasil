import { describe, expect, it } from 'vitest';
import snapshotJson from '../data/snapshot.json';
import { parseSnapshot } from '../data/schema.ts';
import { makeSnapshot } from '../test/fixtures.ts';
import { contributionAt, contributionRange } from './contributions.ts';

const sum = (values: readonly { value: number }[]) => values.reduce((s, v) => s + v.value, 0);

describe('contributionAt', () => {
  it('pondera o crescimento pela participação nominal de um ano antes', () => {
    const snapshot = makeSnapshot(5, {
      gdp: { nominal: [100, 0, 0, 0, 0], yoy: [0, 0, 0, 0, 2] },
      services: { nominal: [60, 0, 0, 0, 0], yoy: [0, 0, 0, 0, 3] },
      industry: { nominal: [25, 0, 0, 0, 0], yoy: [0, 0, 0, 0, 1] },
      agro: { nominal: [5, 0, 0, 0, 0], yoy: [0, 0, 0, 0, -4] },
      taxes: { nominal: [10, 0, 0, 0, 0], yoy: [0, 0, 0, 0, 0] },
    });

    const row = contributionAt(snapshot, 'supply', 4);
    expect(row?.parts.map((p) => [p.id, Number(p.value.toFixed(4))])).toEqual([
      ['services', 1.8],
      ['industry', 0.25],
      ['agro', -0.2],
      ['taxes', 0],
      ['residual', 0.15],
    ]);
  });

  it('subtrai as importações na ótica da demanda', () => {
    const snapshot = makeSnapshot(5, {
      gdp: { nominal: [100, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 0] },
      imports: { nominal: [20, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 10] },
    });
    const imports = contributionAt(snapshot, 'demand', 4)?.parts.find((p) => p.id === 'imports');
    expect(imports?.value).toBeCloseTo(-2);
  });

  it('soma sempre o crescimento do PIB', () => {
    const snapshot = makeSnapshot(6);
    const row = contributionAt(snapshot, 'demand', 5);
    expect(row && sum(row.parts)).toBeCloseTo(row?.total ?? NaN);
  });

  it('ignora trimestres sem ano-base ou com componente ausente', () => {
    expect(contributionAt(makeSnapshot(6), 'supply', 3)).toBeNull();
    const gap = makeSnapshot(6, { agro: { yoy: [1, 1, 1, 1, 1, null] } });
    expect(contributionAt(gap, 'supply', 5)).toBeNull();
  });
});

describe('contribuições nos dados do IBGE', () => {
  const snapshot = parseSnapshot(snapshotJson);
  const rows = contributionRange(snapshot, 'supply', 0, snapshot.periods.length - 1);

  it('cobre todos os trimestres depois do primeiro ano', () => {
    expect(rows).toHaveLength(snapshot.periods.length - 4);
  });

  it('deixa resíduo pequeno na ótica da oferta, o que valida a aproximação', () => {
    const residuals = rows.map((row) => Math.abs(row.parts.at(-1)?.value ?? Infinity));
    const mean = residuals.reduce((a, b) => a + b, 0) / residuals.length;
    expect(mean).toBeLessThan(0.2);
    expect(Math.max(...residuals)).toBeLessThan(1);
  });
});
