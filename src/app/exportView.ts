import { DETAIL_ROWS, SERIES } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { MEASURE_INFO } from '../domain/measures.ts';
import { formatQuarter } from '../domain/quarter.ts';
import { downloadText, toCsv, type Cell } from '../lib/csv.ts';
import type { ViewState } from './viewState.ts';

/** Downloads what the page shows: the selected measure, perspective and period. */
export function exportView(snapshot: Snapshot, view: ViewState, from: number, to: number) {
  const ids = ['gdp', ...DETAIL_ROWS[view.perspective]] as const;
  const header: Cell[] = ['Trimestre', ...ids.map((id) => SERIES[id].label)];
  const rows: Cell[][] = [];
  for (let index = from; index <= to; index++) {
    rows.push([
      formatQuarter(snapshot.periods[index] ?? '', 'short'),
      ...ids.map((id) => snapshot.series[id][view.measure][index] ?? null),
    ]);
  }

  const source = `Fonte: ${snapshot.meta.source}. ${MEASURE_INFO[view.measure].description}, em %.`;
  const name = [
    'atlas-pib',
    view.perspective === 'supply' ? 'oferta' : 'demanda',
    view.measure,
    snapshot.periods[from],
    snapshot.periods[to],
  ].join('_');

  downloadText(`${name}.csv`, toCsv([header, ...rows, [], [source]]));
}
