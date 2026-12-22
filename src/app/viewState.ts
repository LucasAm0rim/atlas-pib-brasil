import { useCallback, useEffect, useState } from 'react';
import {
  SERIES,
  type CycleSeries,
  type Measure,
  type Perspective,
  type SeriesId,
} from '../data/catalog.ts';

export const RANGES = [
  { id: '3a', label: '3 anos', quarters: 12 },
  { id: '5a', label: '5 anos', quarters: 20 },
  { id: '10a', label: '10 anos', quarters: 40 },
  { id: 'tudo', label: 'Desde 1996', quarters: Infinity },
] as const;

export type RangeId = (typeof RANGES)[number]['id'];

export interface ViewState {
  readonly perspective: Perspective;
  readonly measure: Measure;
  readonly range: RangeId;
  /** Linhas de componentes que o leitor ocultou no gráfico de crescimento. */
  readonly hidden: readonly SeriesId[];
  /** Série comparada na seção de ciclos. */
  readonly cycle: CycleSeries;
  /** Trimestre em análise; `null` acompanha a última divulgação. */
  readonly focus: string | null;
}

export const DEFAULT_VIEW: ViewState = {
  perspective: 'supply',
  measure: 'yoy',
  range: '5a',
  hidden: [],
  cycle: 'gdp',
  focus: null,
};

/*
 * A URL faz parte da interface: toda visualização pode ser compartilhada por link.
 * Os parâmetros são em português porque pessoas leem e colam esses endereços.
 */
const PERSPECTIVE_SLUG: Record<Perspective, string> = { supply: 'oferta', demand: 'demanda' };
const MEASURE_SLUG: Record<Measure, string> = {
  qoqSa: 'margem',
  yoy: 'interanual',
  ttm: '4tri',
  ytd: 'ano',
};
const CYCLE_SLUG: Record<CycleSeries, string> = {
  gdp: 'pib',
  households: 'familias',
  investment: 'investimento',
  manufacturing: 'transformacao',
};

const invert = <K extends string>(map: Record<K, string>) =>
  new Map(Object.entries(map).map(([key, slug]) => [slug as string, key as K]));

const PERSPECTIVE_BY_SLUG = invert(PERSPECTIVE_SLUG);
const MEASURE_BY_SLUG = invert(MEASURE_SLUG);
const CYCLE_BY_SLUG = invert(CYCLE_SLUG);
const RANGE_IDS = new Set<string>(RANGES.map((r) => r.id));
const isSeriesId = (value: string): value is SeriesId => Object.hasOwn(SERIES, value);

/** `2026T3` na URL ↔ `2026Q3` no snapshot. */
const focusFromSlug = (slug: string | null, periods: readonly string[]) => {
  const key = slug?.replace('T', 'Q') ?? null;
  return key !== null && periods.includes(key) && key !== periods.at(-1) ? key : null;
};

export function parseViewState(search: string, periods: readonly string[]): ViewState {
  const params = new URLSearchParams(search);
  const range = params.get('periodo') ?? '';
  return {
    perspective: PERSPECTIVE_BY_SLUG.get(params.get('otica') ?? '') ?? DEFAULT_VIEW.perspective,
    measure: MEASURE_BY_SLUG.get(params.get('medida') ?? '') ?? DEFAULT_VIEW.measure,
    range: RANGE_IDS.has(range) ? (range as RangeId) : DEFAULT_VIEW.range,
    hidden: (params.get('ocultar') ?? '').split(',').filter(isSeriesId),
    cycle: CYCLE_BY_SLUG.get(params.get('ciclo') ?? '') ?? DEFAULT_VIEW.cycle,
    focus: focusFromSlug(params.get('trimestre'), periods),
  };
}

/** Só valores diferentes do padrão são gravados, para manter a URL limpa. */
export function serializeViewState(view: ViewState): string {
  const params = new URLSearchParams();
  if (view.perspective !== DEFAULT_VIEW.perspective)
    params.set('otica', PERSPECTIVE_SLUG[view.perspective]);
  if (view.measure !== DEFAULT_VIEW.measure) params.set('medida', MEASURE_SLUG[view.measure]);
  if (view.range !== DEFAULT_VIEW.range) params.set('periodo', view.range);
  if (view.hidden.length) params.set('ocultar', view.hidden.join(','));
  if (view.cycle !== DEFAULT_VIEW.cycle) params.set('ciclo', CYCLE_SLUG[view.cycle]);
  if (view.focus) params.set('trimestre', view.focus.replace('Q', 'T'));
  const query = params.toString().replaceAll('%2C', ',');
  return query ? `?${query}` : '';
}

export function useViewState(periods: readonly string[]) {
  const [view, setView] = useState(() => parseViewState(window.location.search, periods));

  useEffect(() => {
    const query = serializeViewState(view);
    if (query !== window.location.search) {
      window.history.replaceState(null, '', `${window.location.pathname}${query}`);
    }
  }, [view]);

  useEffect(() => {
    const onPopState = () => {
      setView(parseViewState(window.location.search, periods));
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [periods]);

  const update = useCallback((patch: Partial<ViewState>) => {
    setView((current) => ({ ...current, ...patch }));
  }, []);

  return [view, update] as const;
}
