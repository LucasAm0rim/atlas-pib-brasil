import type { CSSProperties } from 'react';
import { SERIES, type Measure, type SeriesId } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { formatQuarter } from '../domain/quarter.ts';
import { formatNumber } from '../lib/format.ts';
import styles from './ActivityHeatmap.module.css';

interface ActivityHeatmapProps {
  readonly snapshot: Snapshot;
  readonly rows: readonly SeriesId[];
  readonly measure: Measure;
  /** Inclusive index range of the columns. */
  readonly from: number;
  readonly to: number;
  readonly caption: string;
}

/**
 * Rate at which the color saturates. Quarter-on-quarter moves are an order of
 * magnitude smaller than annual ones, so each measure gets its own scale.
 */
const SATURATION: Record<Measure, number> = { qoqSa: 3, yoy: 8, ttm: 8, ytd: 8 };

/**
 * Activities × quarters as a real table: screen readers navigate it natively
 * and every value is printed, so color is never the only channel.
 */
export function ActivityHeatmap({
  snapshot,
  rows,
  measure,
  from,
  to,
  caption,
}: ActivityHeatmapProps) {
  const columns = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  return (
    <div className={styles.scroller} tabIndex={0} role="region" aria-label={caption}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.corner}>
              <span className="visually-hidden">Atividade</span>
            </th>
            {columns.map((index) => {
              const period = snapshot.periods[index] ?? '';
              return (
                <th key={index} scope="col" className={styles.period}>
                  <abbr title={formatQuarter(period, 'long')}>
                    {formatQuarter(period, 'compact')}
                  </abbr>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((id) => {
            const series = SERIES[id];
            const isChild = 'parent' in series;
            const isParent = rows.some(
              (other) => (SERIES[other] as { parent?: string }).parent === id,
            );
            return (
              <tr
                key={id}
                className={isParent ? styles.parent : isChild ? styles.child : undefined}
              >
                <th scope="row" className={styles.rowHead} title={series.label}>
                  {series.short}
                </th>
                {columns.map((index) => {
                  const value = snapshot.series[id][measure][index] ?? null;
                  if (value === null) {
                    return (
                      <td key={index} className={styles.empty}>
                        <span aria-label="não publicado">–</span>
                      </td>
                    );
                  }
                  const strength = Math.min(1, Math.abs(value) / SATURATION[measure]) ** 0.75;
                  return (
                    <td
                      key={index}
                      className={styles.cell}
                      data-sign={value >= 0 ? 'up' : 'down'}
                      data-strong={strength > 0.7 || undefined}
                      style={{ '--strength': `${Math.round(strength * 100)}%` } as CSSProperties}
                    >
                      {formatNumber(value, { signed: true })}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
