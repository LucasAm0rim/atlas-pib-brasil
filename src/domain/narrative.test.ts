import { describe, expect, it } from 'vitest';
import snapshotJson from '../data/snapshot.json';
import { parseSnapshot } from '../data/schema.ts';
import { MINUS } from '../lib/format.ts';
import { makeSnapshot } from '../test/fixtures.ts';
import { buildHeadline, buildInsights } from './narrative.ts';

/** Eight quarters (2020Q1–2021Q4) with the given GDP q/q path and level path. */
const withGdp = (qoqSa: number[], level?: number[]) =>
  makeSnapshot(qoqSa.length, {
    gdp: { qoqSa, ...(level ? { level } : {}), yoy: qoqSa.map(() => 1.5), ttm: qoqSa.map(() => 2) },
  });

const title = (qoqSa: number[], level?: number[]) =>
  buildHeadline(withGdp(qoqSa, level), qoqSa.length - 1).title;

describe('buildHeadline', () => {
  const falling = [5, 4, 3, 2, 1, 1, 1, 0];

  it('reports a plain fall', () => {
    expect(title([1, -1, 1, -0.4], [100, 99, 100, 99])).toBe(
      'PIB recua 0,4% no 4º trimestre de 2020',
    );
  });

  it('notes when a fall ends a run of growth', () => {
    expect(title([1, 1, 1, -0.4], falling.slice(0, 4))).toBe(
      'PIB recua 0,4% no 4º trimestre de 2020 e interrompe três altas seguidas',
    );
  });

  it('flags a technical recession on the second fall', () => {
    expect(title([1, -1, -0.5], [100, 99, 98])).toBe(
      'PIB recua 0,5% no 3º trimestre de 2020 e o país entra em recessão técnica',
    );
  });

  it('counts longer runs of contraction', () => {
    expect(title([-1, -1, -1, -1], [100, 99, 98, 97])).toBe(
      'PIB recua 1,0% no 4º trimestre de 2020, a quarta queda seguida',
    );
  });

  it('celebrates a new record', () => {
    expect(title([1, 1, 0.5], [100, 101, 102])).toBe(
      'PIB cresce 0,5% no 3º trimestre de 2020 e renova o recorde da série',
    );
  });

  it('names the exit from a recession before any record', () => {
    expect(title([-1, -1, 2], [100, 99, 101])).toBe(
      'PIB cresce 2,0% no 3º trimestre de 2020 e deixa a recessão técnica',
    );
  });

  it('counts runs of growth below the peak', () => {
    expect(title([1, 1, 1], [110, 101, 102])).toBe(
      'PIB cresce 1,0% no 3º trimestre de 2020, a terceira alta seguida',
    );
  });

  it('reads rounding-level moves as stability', () => {
    expect(title([1, 0.04], [100, 99])).toBe('PIB fica estável no 2º trimestre de 2020');
  });

  it('writes the lede from year-on-year, four-quarter and level data', () => {
    const { lede } = buildHeadline(withGdp([1, 1, -1], [100, 102, 101]), 2);
    expect(lede).toBe(
      'Sobre o 3º trimestre de 2019, a economia cresceu 1,5%; em quatro trimestres, a alta acumulada é de 2,0%. O nível de atividade está 1,0% abaixo do pico, registrado no 2º trimestre de 2020.',
    );
  });
});

describe('buildInsights', () => {
  it('explains the drivers of year-on-year growth', () => {
    const snapshot = makeSnapshot(5, {
      gdp: { nominal: [100, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 1] },
      services: { nominal: [60, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 2] },
      industry: { nominal: [25, 1, 1, 1, 1], yoy: [0, 0, 0, 0, -1] },
      agro: { nominal: [5, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 4] },
      taxes: { nominal: [10, 1, 1, 1, 1], yoy: [0, 0, 0, 0, 0] },
    });
    const drivers = buildInsights(snapshot, 'supply', 4).find((i) => i.id === 'drivers');
    expect(drivers?.text).toBe(
      'A alta interanual de 1,0% veio sobretudo dos serviços (+1,2\u00a0p.p.) e da agropecuária (+0,2\u00a0p.p.). Em sentido oposto, a indústria tirou 0,3\u00a0p.p.',
    );
  });

  it('produces all four notes for the latest IBGE quarter', () => {
    const snapshot = parseSnapshot(snapshotJson);
    const latest = snapshot.periods.length - 1;
    for (const perspective of ['supply', 'demand'] as const) {
      const insights = buildInsights(snapshot, perspective, latest);
      expect(insights.map((i) => i.id)).toEqual(['drivers', 'margin', 'breadth', 'history']);
      for (const { text } of insights) expect(text).not.toMatch(/undefined|NaN|null/);
    }
  });

  it('can narrate every quarter in the series', () => {
    const snapshot = parseSnapshot(snapshotJson);
    snapshot.periods.forEach((_, index) => {
      const { title: headline, lede } = buildHeadline(snapshot, index);
      expect(`${headline} ${lede}`).not.toMatch(/undefined|NaN|null|-\d/);
      expect(headline).toMatch(/^PIB (cresce|recua|fica)/);
    });
    expect(MINUS).toBe('−');
  });
});
