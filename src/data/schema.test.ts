import { describe, expect, it } from 'vitest';
import { makeSnapshot } from '../test/fixtures.ts';
import { parseSnapshot } from './schema.ts';
import snapshotJson from './snapshot.json';

describe('parseSnapshot', () => {
  it('accepts the committed IBGE snapshot', () => {
    const snapshot = parseSnapshot(snapshotJson);
    expect(snapshot.periods.length).toBeGreaterThan(100);
    expect(snapshot.periods[0]).toBe('1996Q2');
  });

  it('rejects gaps in the time axis', () => {
    const snapshot = makeSnapshot(8);
    const broken = { ...snapshot, periods: snapshot.periods.toSpliced(3, 1, '2030Q1') };
    expect(() => parseSnapshot(broken)).toThrow(/gap/);
  });

  it('rejects series with the wrong length', () => {
    const snapshot = makeSnapshot(8);
    const broken = {
      ...snapshot,
      series: { ...snapshot.series, agro: { ...snapshot.series.agro, yoy: [1, 2] } },
    };
    expect(() => parseSnapshot(broken)).toThrow(/agro\.yoy/);
  });

  it('requires a complete GDP series', () => {
    const snapshot = makeSnapshot(8);
    const gdp = { ...snapshot.series.gdp, qoqSa: [null, 1, 1, 1, 1, 1, 1, 1] };
    expect(() => parseSnapshot({ ...snapshot, series: { ...snapshot.series, gdp } })).toThrow(
      /gdp\.qoqSa/,
    );
  });
});
