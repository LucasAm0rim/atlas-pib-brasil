import { SERIES } from '../data/catalog.ts';
import type { PeakGap } from '../domain/cycles.ts';
import { formatQuarter } from '../domain/quarter.ts';
import { formatPercent } from '../lib/format.ts';
import styles from './PeakGapTable.module.css';

interface PeakGapTableProps {
  readonly gaps: readonly PeakGap[];
  readonly periods: readonly string[];
  readonly caption: string;
}

/** Distância de cada série até o próprio pico; a barra cresce para a esquerda. */
export function PeakGapTable({ gaps, periods, caption }: PeakGapTableProps) {
  const widest = Math.max(1, ...gaps.map((item) => -item.gap));

  return (
    <table className={styles.table}>
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Série</th>
          <td aria-hidden="true" className={styles.track} />
          <th scope="col" className={styles.value}>
            Distância
          </th>
          <th scope="col" className={styles.peak}>
            Pico
          </th>
        </tr>
      </thead>
      <tbody>
        {gaps.map(({ id, gap, peakIndex }) => {
          const atPeak = gap > -0.05;
          return (
            <tr key={id}>
              <th scope="row">{SERIES[id].short}</th>
              <td aria-hidden="true" className={styles.track}>
                <span
                  className={`${styles.bar} ${atPeak ? styles.atPeak : ''}`}
                  style={{ width: `${(-gap / widest) * 100}%` }}
                />
              </td>
              <td className={styles.value}>{atPeak ? 'no pico' : formatPercent(gap)}</td>
              <td className={styles.peak}>{formatQuarter(periods[peakIndex] ?? '', 'compact')}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
