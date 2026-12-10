/**
 * Catalog of the National Accounts series used by the dashboard.
 *
 * This module is the single source of truth for series identity: the IBGE
 * classification code (used by the fetch script), the display labels and the
 * categorical color slot (used by the UI). It has no runtime dependencies so it
 * can be imported both by the browser bundle and by `scripts/fetch-ibge.ts`.
 */

export const MEASURES = ['qoqSa', 'yoy', 'ttm', 'ytd'] as const;
/** Growth-rate measures published by IBGE (table 5932). */
export type Measure = (typeof MEASURES)[number];

export type Perspective = 'supply' | 'demand';

/** Categorical slot, resolved to a color by the theme (see tokens.css). */
export type ColorSlot = 1 | 2 | 3 | 4 | 5;

export interface SeriesDef {
  readonly ibgeCode: number;
  readonly label: string;
  /** Short label for tight spaces: heatmap rows, tooltips on mobile. */
  readonly short: string;
  /** Definite article, for running text: "da indústria", "dos serviços". */
  readonly article: 'o' | 'a' | 'os' | 'as';
  readonly perspective: Perspective | 'aggregate';
  /** Parent aggregate for sub-activities (e.g. manufacturing → industry). */
  readonly parent?: 'industry' | 'services';
  readonly slot?: ColorSlot;
}

export const SERIES = {
  gdp: { ibgeCode: 90707, article: 'o', label: 'PIB', short: 'PIB', perspective: 'aggregate' },
  gva: {
    ibgeCode: 90705,
    article: 'o',
    label: 'Valor adicionado a preços básicos',
    short: 'Valor adicionado',
    perspective: 'aggregate',
  },

  services: {
    ibgeCode: 90696,
    article: 'os',
    label: 'Serviços',
    short: 'Serviços',
    perspective: 'supply',
    slot: 1,
  },
  industry: {
    ibgeCode: 90691,
    article: 'a',
    label: 'Indústria',
    short: 'Indústria',
    perspective: 'supply',
    slot: 2,
  },
  agro: {
    ibgeCode: 90687,
    article: 'a',
    label: 'Agropecuária',
    short: 'Agropecuária',
    perspective: 'supply',
    slot: 3,
  },
  taxes: {
    ibgeCode: 90706,
    article: 'os',
    label: 'Impostos líquidos sobre produtos',
    short: 'Impostos',
    perspective: 'supply',
    slot: 4,
  },

  extractive: {
    ibgeCode: 90692,
    article: 'as',
    label: 'Indústrias extrativas',
    short: 'Extrativa',
    perspective: 'supply',
    parent: 'industry',
  },
  manufacturing: {
    ibgeCode: 90693,
    article: 'as',
    label: 'Indústrias de transformação',
    short: 'Transformação',
    perspective: 'supply',
    parent: 'industry',
  },
  utilities: {
    ibgeCode: 90695,
    article: 'a',
    label: 'Eletricidade, gás, água e resíduos',
    short: 'Eletricidade e água',
    perspective: 'supply',
    parent: 'industry',
  },
  construction: {
    ibgeCode: 90694,
    article: 'a',
    label: 'Construção',
    short: 'Construção',
    perspective: 'supply',
    parent: 'industry',
  },
  trade: {
    ibgeCode: 90697,
    article: 'o',
    label: 'Comércio',
    short: 'Comércio',
    perspective: 'supply',
    parent: 'services',
  },
  transport: {
    ibgeCode: 90698,
    article: 'o',
    label: 'Transporte, armazenagem e correio',
    short: 'Transporte',
    perspective: 'supply',
    parent: 'services',
  },
  information: {
    ibgeCode: 90699,
    article: 'a',
    label: 'Informação e comunicação',
    short: 'Informação',
    perspective: 'supply',
    parent: 'services',
  },
  finance: {
    ibgeCode: 90700,
    article: 'as',
    label: 'Atividades financeiras e de seguros',
    short: 'Financeiro',
    perspective: 'supply',
    parent: 'services',
  },
  realEstate: {
    ibgeCode: 90702,
    article: 'as',
    label: 'Atividades imobiliárias',
    short: 'Imobiliário',
    perspective: 'supply',
    parent: 'services',
  },
  otherServices: {
    ibgeCode: 90701,
    article: 'as',
    label: 'Outras atividades de serviços',
    short: 'Outros serviços',
    perspective: 'supply',
    parent: 'services',
  },
  publicAdmin: {
    ibgeCode: 90703,
    article: 'a',
    label: 'Administração, saúde e educação públicas',
    short: 'Adm. pública',
    perspective: 'supply',
    parent: 'services',
  },

  households: {
    ibgeCode: 93404,
    article: 'o',
    label: 'Consumo das famílias',
    short: 'Famílias',
    perspective: 'demand',
    slot: 1,
  },
  government: {
    ibgeCode: 93405,
    article: 'o',
    label: 'Consumo do governo',
    short: 'Governo',
    perspective: 'demand',
    slot: 2,
  },
  investment: {
    ibgeCode: 93406,
    article: 'a',
    label: 'Formação bruta de capital fixo',
    short: 'Investimento',
    perspective: 'demand',
    slot: 3,
  },
  exports: {
    ibgeCode: 93407,
    article: 'as',
    label: 'Exportações',
    short: 'Exportações',
    perspective: 'demand',
    slot: 4,
  },
  imports: {
    ibgeCode: 93408,
    article: 'as',
    label: 'Importações',
    short: 'Importações',
    perspective: 'demand',
    slot: 5,
  },
  /** Published only at current prices: enters the contribution chart as a residual. */
  inventories: {
    ibgeCode: 102880,
    article: 'a',
    label: 'Variação de estoques',
    short: 'Estoques',
    perspective: 'demand',
  },
} as const satisfies Record<string, SeriesDef>;

export type SeriesId = keyof typeof SERIES;

export const SERIES_IDS = Object.keys(SERIES) as SeriesId[];

/** Top-level components of each perspective, in their fixed color order. */
export const COMPONENTS: Record<Perspective, readonly SeriesId[]> = {
  supply: ['services', 'industry', 'agro', 'taxes'],
  demand: ['households', 'government', 'investment', 'exports', 'imports'],
};

/** Rows of the activity heatmap, grouped under their parent aggregate. */
export const DETAIL_ROWS: Record<Perspective, readonly SeriesId[]> = {
  supply: [
    'agro',
    'industry',
    'extractive',
    'manufacturing',
    'utilities',
    'construction',
    'services',
    'trade',
    'transport',
    'information',
    'finance',
    'realEstate',
    'otherServices',
    'publicAdmin',
    'taxes',
  ],
  demand: ['households', 'government', 'investment', 'exports', 'imports'],
};

/** The twelve activities IBGE opens below the three big sectors: basis of the diffusion index. */
export const ACTIVITIES: readonly SeriesId[] = [
  'agro',
  'extractive',
  'manufacturing',
  'utilities',
  'construction',
  'trade',
  'transport',
  'information',
  'finance',
  'realEstate',
  'otherServices',
  'publicAdmin',
];

export const getSeries = (id: SeriesId): SeriesDef => SERIES[id];
