import { describe, expect, it } from 'vitest';
import snapshotJson from '../data/snapshot.json';
import { parseSnapshot } from '../data/schema.ts';
import { MINUS } from '../lib/format.ts';
import { makeSnapshot } from '../test/fixtures.ts';
import { buildHeadline, buildInsights } from './narrative.ts';

/** Trimestres a partir de 2020Q1, com a trajetória dada do PIB na margem e em nível. */
const withGdp = (qoqSa: number[], level?: number[]) =>
  makeSnapshot(qoqSa.length, {
    gdp: { qoqSa, ...(level ? { level } : {}), yoy: qoqSa.map(() => 1.5), ttm: qoqSa.map(() => 2) },
  });

const title = (qoqSa: number[], level?: number[]) =>
  buildHeadline(withGdp(qoqSa, level), qoqSa.length - 1).title;

describe('buildHeadline', () => {
  const falling = [5, 4, 3, 2, 1, 1, 1, 0];

  it('relata uma queda simples', () => {
    expect(title([1, -1, 1, -0.4], [100, 99, 100, 99])).toBe(
      'PIB recua 0,4% no 4º trimestre de 2020',
    );
  });

  it('avisa quando a queda encerra uma sequência de altas', () => {
    expect(title([1, 1, 1, -0.4], falling.slice(0, 4))).toBe(
      'PIB recua 0,4% no 4º trimestre de 2020 e interrompe três altas seguidas',
    );
  });

  it('aponta recessão técnica na segunda queda', () => {
    expect(title([1, -1, -0.5], [100, 99, 98])).toBe(
      'PIB recua 0,5% no 3º trimestre de 2020 e o país entra em recessão técnica',
    );
  });

  it('conta sequências mais longas de queda', () => {
    expect(title([-1, -1, -1, -1], [100, 99, 98, 97])).toBe(
      'PIB recua 1,0% no 4º trimestre de 2020, a quarta queda seguida',
    );
  });

  it('registra um novo recorde', () => {
    expect(title([1, 1, 0.5], [100, 101, 102])).toBe(
      'PIB cresce 0,5% no 3º trimestre de 2020 e renova o recorde da série',
    );
  });

  it('menciona a saída da recessão antes do recorde', () => {
    expect(title([-1, -1, 2], [100, 99, 101])).toBe(
      'PIB cresce 2,0% no 3º trimestre de 2020 e deixa a recessão técnica',
    );
  });

  it('conta altas seguidas abaixo do pico', () => {
    expect(title([1, 1, 1], [110, 101, 102])).toBe(
      'PIB cresce 1,0% no 3º trimestre de 2020, a terceira alta seguida',
    );
  });

  it('lê variações de arredondamento como estabilidade', () => {
    expect(title([1, 0.04], [100, 99])).toBe('PIB fica estável no 2º trimestre de 2020');
  });

  it('escreve a abertura com dados interanuais, de quatro trimestres e de nível', () => {
    const { lede } = buildHeadline(withGdp([1, 1, -1], [100, 102, 101]), 2);
    expect(lede).toBe(
      'Sobre o 3º trimestre de 2019, a economia cresceu 1,5%; em quatro trimestres, a alta acumulada é de 2,0%. O nível de atividade está 1,0% abaixo do pico, registrado no 2º trimestre de 2020.',
    );
  });
});

describe('buildInsights', () => {
  it('explica o que puxou o crescimento interanual', () => {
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

  it('produz todas as notas para o trimestre mais recente do IBGE', () => {
    const snapshot = parseSnapshot(snapshotJson);
    const latest = snapshot.periods.length - 1;
    for (const perspective of ['supply', 'demand'] as const) {
      const insights = buildInsights(snapshot, perspective, latest);
      expect(insights.map((i) => i.id)).toEqual([
        'drivers',
        'margin',
        'breadth',
        'carryOver',
        'history',
      ]);
      for (const { text } of insights) expect(text).not.toMatch(/undefined|NaN|null/);
    }
  });

  it('chama de estabilidade as taxas que aparecem como 0,0', () => {
    const flat = makeSnapshot(6, {
      gdp: { qoqSa: [1, 1, 1, 1, 1, 1], yoy: [1, 1, 1, 1, 1, 0], ttm: [1, 1, 1, 1, 1, 0] },
      services: { nominal: [1, 1, 1, 1, 1, 1], yoy: [1, 1, 1, 1, 1, 2] },
      agro: { nominal: [1, 1, 1, 1, 1, 1], yoy: [1, 1, 1, 1, 1, -3] },
    });
    const { lede } = buildHeadline(flat, 5);
    expect(lede).toContain(
      'a economia ficou estável; em quatro trimestres, o resultado acumulado é de estabilidade.',
    );
    const drivers = buildInsights(flat, 'supply', 5).find((note) => note.id === 'drivers');
    expect(drivers?.text).toBe(
      'O PIB ficou estável na comparação interanual. As maiores contribuições vieram dos serviços (+2,0\u00a0p.p.) e da agropecuária (−3,0\u00a0p.p.).',
    );
  });

  it('nunca afirma alta ou queda de 0,0% nos dados do IBGE', () => {
    const snapshot = parseSnapshot(snapshotJson);
    snapshot.periods.forEach((_, index) => {
      const { title: headline, lede } = buildHeadline(snapshot, index);
      const notes = buildInsights(snapshot, 'supply', index).map((note) => note.text);
      expect([headline, lede, ...notes].join(' ')).not.toMatch(
        /(cresceu|encolheu|cresce|recua) 0,0%|(alta|queda) (acumulada é )?(interanual )?de 0,0%/,
      );
    });
  });

  it('descreve o carregamento conforme o trimestre', () => {
    const levels = [100, 100, 100, 100, 104, 104, 104, 104];
    const at = (index: number) =>
      buildInsights(makeSnapshot(8, { gdp: { level: levels } }), 'supply', index).find(
        (note) => note.id === 'carryOver',
      )?.text;
    expect(at(4)).toBe(
      'Se o PIB ficar estável nos próximos trimestres, 2021 terá alta de 4,0% na média anual.',
    );
    expect(at(6)).toBe(
      'Se o PIB ficar estável no 4º trimestre, 2021 terá alta de 4,0% na média anual.',
    );
    expect(at(7)).toBe(
      'Se o PIB ficar no nível atual ao longo do próximo ano, 2022 terá crescimento próximo de zero na média anual.',
    );
  });

  it('consegue narrar todos os trimestres da série', () => {
    const snapshot = parseSnapshot(snapshotJson);
    snapshot.periods.forEach((_, index) => {
      const { title: headline, lede } = buildHeadline(snapshot, index);
      expect(`${headline} ${lede}`).not.toMatch(/undefined|NaN|null|-\d/);
      expect(headline).toMatch(/^PIB (cresce|recua|fica)/);
    });
    expect(MINUS).toBe('−');
  });
});
