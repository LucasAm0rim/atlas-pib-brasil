import { Sparkline } from '../components/charts/Sparkline.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import { MEASURES, type Measure } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { directionOf, nominalTtm } from '../domain/indicators.ts';
import { MEASURE_INFO } from '../domain/measures.ts';
import { formatQuarter } from '../domain/quarter.ts';
import { formatPercent, formatPoints, formatTrillions } from '../lib/format.ts';
import styles from './StatStrip.module.css';

interface StatStripProps {
  readonly snapshot: Snapshot;
  readonly focus: number;
}

const TREND_QUARTERS = 12;

function GrowthTile({ snapshot, focus, measure }: StatStripProps & { readonly measure: Measure }) {
  const values = snapshot.series.gdp[measure];
  const value = values[focus];
  const previous = values[focus - 1];
  const previousPeriod = snapshot.periods[focus - 1];
  if (value == null) return null;

  const change = previous == null ? null : value - previous;
  const direction = change === null ? 'flat' : directionOf(change);
  const trend = values.slice(Math.max(0, focus - TREND_QUARTERS + 1), focus + 1);

  return (
    <div className={styles.tile}>
      <dt className={styles.label} title={MEASURE_INFO[measure].description}>
        {MEASURE_INFO[measure].label}
      </dt>
      <dd className={styles.value}>{formatPercent(value, { signed: true })}</dd>
      <dd className={styles.foot}>
        {change !== null && previousPeriod && (
          <span className={styles.delta} data-direction={direction}>
            <Icon name={direction} width={16} height={16} />
            {formatPoints(change)}
            <span className={styles.vs}> sobre o {formatQuarter(previousPeriod, 'compact')}</span>
          </span>
        )}
        <Sparkline values={trend} />
      </dd>
    </div>
  );
}

export function StatStrip({ snapshot, focus }: StatStripProps) {
  const nominal = nominalTtm(snapshot, focus);

  return (
    <section aria-label="PIB no trimestre">
      <dl className={styles.strip}>
        {MEASURES.map((measure) => (
          <GrowthTile key={measure} snapshot={snapshot} focus={focus} measure={measure} />
        ))}
        {nominal !== null && (
          <div className={styles.tile}>
            <dt className={styles.label}>PIB em 4 trimestres</dt>
            <dd className={styles.value}>{formatTrillions(nominal)}</dd>
            <dd className={styles.foot}>
              <span className={styles.vs}>Valores correntes, sem correção pela inflação</span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
