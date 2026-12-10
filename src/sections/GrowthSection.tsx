import { useMemo, useState, type CSSProperties } from 'react';
import type { ViewState } from '../app/viewState.ts';
import { seriesColor } from '../components/charts/colors.ts';
import { GrowthChart, type GrowthSeries } from '../components/charts/GrowthChart.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import button from '../components/ui/Button.module.css';
import { COMPONENTS, SERIES, type SeriesId } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { MEASURE_INFO } from '../domain/measures.ts';
import { buildInsights } from '../domain/narrative.ts';
import { formatQuarter } from '../domain/quarter.ts';
import { formatMaybe, formatPercent } from '../lib/format.ts';
import styles from './GrowthSection.module.css';
import section from './Section.module.css';

interface GrowthSectionProps {
  readonly snapshot: Snapshot;
  readonly view: ViewState;
  readonly onChange: (patch: Partial<ViewState>) => void;
  readonly from: number;
  readonly to: number;
  readonly onFocus: (index: number) => void;
}

export function GrowthSection({ snapshot, view, onChange, from, to, onFocus }: GrowthSectionProps) {
  const [asTable, setAsTable] = useState(false);
  const { perspective, measure, hidden } = view;
  const components = COMPONENTS[perspective];
  const periods = useMemo(() => snapshot.periods.slice(from, to + 1), [snapshot, from, to]);

  const series = useMemo<GrowthSeries[]>(
    () =>
      (['gdp', ...components] as SeriesId[])
        .filter((id) => !hidden.includes(id))
        .map((id) => ({
          id,
          label: SERIES[id].short,
          values: snapshot.series[id][measure].slice(from, to + 1),
        })),
    [snapshot, components, hidden, measure, from, to],
  );

  const insights = useMemo(
    () => buildInsights(snapshot, perspective, to),
    [snapshot, perspective, to],
  );

  const toggle = (id: SeriesId) => {
    onChange({ hidden: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id] });
  };

  const title = `Crescimento por componente, ${perspective === 'supply' ? 'ótica da oferta' : 'ótica da demanda'}`;

  return (
    <section className={section.section} aria-labelledby="crescimento">
      <header className={section.head}>
        <div>
          <h2 id="crescimento" className={section.title}>
            {title}
          </h2>
          <p className={section.description}>
            {MEASURE_INFO[measure].description}, em %. De {formatQuarter(periods[0] ?? '')} a{' '}
            {formatQuarter(periods.at(-1) ?? '')}.
          </p>
        </div>
      </header>

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={section.toolbar}>
            {(['gdp', ...components] as SeriesId[]).map((id) => {
              const on = !hidden.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={section.chip}
                  aria-pressed={on}
                  disabled={id === 'gdp'}
                  title={
                    id === 'gdp'
                      ? 'O PIB fica sempre visível'
                      : `Mostrar ou ocultar ${SERIES[id].label}`
                  }
                  onClick={() => {
                    toggle(id);
                  }}
                >
                  <span
                    className={section.key}
                    style={{ '--key': seriesColor(id) } as CSSProperties}
                  />
                  {SERIES[id].short}
                </button>
              );
            })}
            <span className={section.spacer} />
            <button
              type="button"
              className={`${button.button} ${button.quiet}`}
              aria-pressed={asTable}
              onClick={() => {
                setAsTable((v) => !v);
              }}
            >
              <Icon name={asTable ? 'chart' : 'table'} />
              {asTable ? 'Ver gráfico' : 'Ver tabela'}
            </button>
          </div>

          {asTable ? (
            <GrowthTable periods={periods} series={series} />
          ) : (
            <GrowthChart
              periods={periods}
              series={series}
              label={title}
              onSelect={(offset) => {
                onFocus(from + offset);
              }}
            />
          )}
        </div>

        <aside className={styles.reading} aria-labelledby="leitura">
          <h3 id="leitura" className={styles.readingTitle}>
            Leitura do {formatQuarter(snapshot.periods[to] ?? '', 'short')}
          </h3>
          <dl className={styles.insights}>
            {insights.map((insight) => (
              <div key={insight.id}>
                <dt>{insight.label}</dt>
                <dd>{insight.text}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  );
}

function GrowthTable({
  periods,
  series,
}: {
  readonly periods: readonly string[];
  readonly series: readonly GrowthSeries[];
}) {
  const rows = periods.map((period, index) => ({ period, index })).reverse();
  return (
    <div
      className={styles.tableScroller}
      tabIndex={0}
      role="region"
      aria-label="Tabela de crescimento"
    >
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Trimestre</th>
            {series.map((s) => (
              <th key={s.id} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ period, index }) => (
            <tr key={period}>
              <th scope="row">{formatQuarter(period)}</th>
              {series.map((s) => (
                <td key={s.id}>
                  {formatMaybe(s.values[index] ?? null, (v) => formatPercent(v, { signed: true }))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
