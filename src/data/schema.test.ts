import { describe, expect, it } from 'vitest';
import { makeSnapshot } from '../test/fixtures.ts';
import { parseSnapshot } from './schema.ts';
import snapshotJson from './snapshot.json';

describe('parseSnapshot', () => {
  it('aceita o snapshot do IBGE versionado', () => {
    const snapshot = parseSnapshot(snapshotJson);
    expect(snapshot.periods.length).toBeGreaterThan(100);
    expect(snapshot.periods[0]).toBe('1996Q2');
  });

  it('rejeita lacunas no eixo do tempo', () => {
    const snapshot = makeSnapshot(8);
    const broken = { ...snapshot, periods: snapshot.periods.toSpliced(3, 1, '2030Q1') };
    expect(() => parseSnapshot(broken)).toThrow(/lacuna/);
  });

  it('rejeita séries com o tamanho errado', () => {
    const snapshot = makeSnapshot(8);
    const broken = {
      ...snapshot,
      series: { ...snapshot.series, agro: { ...snapshot.series.agro, yoy: [1, 2] } },
    };
    expect(() => parseSnapshot(broken)).toThrow(/agro\.yoy/);
  });

  it('exige a série do PIB completa', () => {
    const snapshot = makeSnapshot(8);
    const gdp = { ...snapshot.series.gdp, qoqSa: [null, 1, 1, 1, 1, 1, 1, 1] };
    expect(() => parseSnapshot({ ...snapshot, series: { ...snapshot.series, gdp } })).toThrow(
      /gdp\.qoqSa/,
    );
  });
});
