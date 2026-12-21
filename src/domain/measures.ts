import type { Measure } from '../data/catalog.ts';

export interface MeasureInfo {
  readonly label: string;
  /** O que a taxa compara, em linguagem simples. */
  readonly description: string;
}

export const MEASURE_INFO: Readonly<Record<Measure, MeasureInfo>> = {
  qoqSa: {
    label: 'Na margem',
    description: 'Variação sobre o trimestre anterior, com ajuste sazonal',
  },
  yoy: {
    label: 'Interanual',
    description: 'Variação sobre o mesmo trimestre do ano anterior',
  },
  ttm: {
    label: 'Em 4 trimestres',
    description: 'Acumulado em quatro trimestres sobre os quatro anteriores',
  },
  ytd: {
    label: 'No ano',
    description: 'Acumulado no ano sobre o mesmo período do ano anterior',
  },
};
