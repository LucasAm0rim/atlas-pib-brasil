/**
 * Catálogo das séries das Contas Nacionais usadas no painel.
 *
 * Este módulo é a única referência para a identidade das séries: o código de
 * classificação do IBGE (usado na coleta), os rótulos e a posição na paleta de
 * cores (usados na interface). Não tem dependências em tempo de execução, então
 * pode ser importado pelo navegador e por `scripts/fetch-ibge.ts`.
 */

export const MEASURES = ['qoqSa', 'yoy', 'ttm', 'ytd'] as const;
/** Taxas de crescimento divulgadas pelo IBGE (tabela 5932). */
export type Measure = (typeof MEASURES)[number];

export type Perspective = 'supply' | 'demand';

/** Posição na paleta categórica, convertida em cor pelo tema (ver tokens.css). */
export type ColorSlot = 1 | 2 | 3 | 4 | 5;

export interface SeriesDef {
  readonly ibgeCode: number;
  readonly label: string;
  /** Rótulo curto para espaços apertados: linhas do mapa e tooltips no celular. */
  readonly short: string;
  /** Artigo definido, para o texto corrido: "da indústria", "dos serviços". */
  readonly article: 'o' | 'a' | 'os' | 'as';
  readonly perspective: Perspective | 'aggregate';
  /** Setor a que a atividade pertence (por exemplo, transformação → indústria). */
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
  /** Divulgada só a preços correntes: entra no gráfico de contribuições como resíduo. */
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

/** Componentes principais de cada ótica, na ordem fixa das cores. */
export const COMPONENTS: Record<Perspective, readonly SeriesId[]> = {
  supply: ['services', 'industry', 'agro', 'taxes'],
  demand: ['households', 'government', 'investment', 'exports', 'imports'],
};

/** Linhas do mapa de atividades, agrupadas pelo setor. */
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

/** As doze atividades que o IBGE abre dentro dos três grandes setores: base do índice de difusão. */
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

/** Séries que o leitor pode comparar na seção de ciclos. */
export const CYCLE_SERIES = [
  'gdp',
  'households',
  'investment',
  'manufacturing',
] as const satisfies readonly SeriesId[];
export type CycleSeries = (typeof CYCLE_SERIES)[number];

export const getSeries = (id: SeriesId): SeriesDef => SERIES[id];
