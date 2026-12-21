import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useMemo } from 'react';
import type { SeriesId } from '../../data/catalog.ts';
import type { Values } from '../../data/schema.ts';
import { formatQuarter } from '../../domain/quarter.ts';
import { formatPercent } from '../../lib/format.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import { yearTicks } from './axis.ts';
import styles from './Chart.module.css';
import { seriesColor } from './colors.ts';
import { Tooltip, TooltipRows } from './Tooltip.tsx';
import { useCrosshair } from './useCrosshair.ts';

export interface GrowthSeries {
  readonly id: SeriesId;
  readonly label: string;
  readonly values: Values;
}

interface GrowthChartProps {
  readonly periods: readonly string[];
  /** Desenhadas em ordem; a linha do PIB vem por último para ficar por cima. */
  readonly series: readonly GrowthSeries[];
  readonly label: string;
  readonly onSelect: (offset: number) => void;
}

const HEIGHT = 340;
const MARGIN = { top: 12, right: 12, bottom: 28, left: 44 };

export function GrowthChart({ periods, series, label, onSelect }: GrowthChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

  const ordered = useMemo(
    () => [...series.filter((s) => s.id !== 'gdp'), ...series.filter((s) => s.id === 'gdp')],
    [series],
  );

  const { x, y, yTicks } = useMemo(() => {
    const values = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
    const low = Math.min(0, ...values);
    const high = Math.max(0, ...values);
    const y = scaleLinear().domain([low, high]).range([plotHeight, 0]).nice(6);
    const x = scaleLinear()
      .domain([0, Math.max(1, periods.length - 1)])
      .range([0, plotWidth]);
    return { x, y, yTicks: y.ticks(6) };
  }, [series, periods.length, plotWidth, plotHeight]);

  const { active, bind } = useCrosshair({
    count: periods.length,
    indexAt: (px) => Math.round(x.invert(px)),
    offsetX: MARGIN.left,
    onSelect,
  });

  const xTicks = useMemo(() => yearTicks(periods, plotWidth), [periods, plotWidth]);
  const pathFor = (values: Values) =>
    line<number | null>()
      .defined((v) => v !== null)
      .x((_, i) => x(i))
      .y((v) => y(v ?? 0))(values) ?? '';

  const tooltipRows =
    active === null
      ? []
      : series
          .map((s) => ({ s, value: s.values[active] ?? null }))
          .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))
          .map(({ s, value }) => ({
            key: s.id,
            label: s.label,
            value: value === null ? 'não publicado' : formatPercent(value, { signed: true }),
            color: seriesColor(s.id),
            mark: 'line' as const,
          }));

  const anchorY =
    active === null
      ? 0
      : Math.min(...series.map((s) => y(s.values[active] ?? 0))) + MARGIN.top - 24;

  return (
    <figure ref={ref} className={styles.figure}>
      {width > 0 && (
        <svg
          className={styles.plot}
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${label}. Use as setas para percorrer os trimestres.`}
          {...bind}
        >
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {yTicks.map((tick) => (
              <g key={tick} transform={`translate(0,${y(tick)})`}>
                <line className={tick === 0 ? styles.baseline : styles.grid} x2={plotWidth} />
                <text className={styles.tick} x={-10} dy="0.32em" textAnchor="end">
                  {formatPercent(tick, { digits: Number.isInteger(tick) ? 0 : 1 })}
                </text>
              </g>
            ))}

            {xTicks.map((index) => (
              <text
                key={index}
                className={styles.tick}
                x={x(index)}
                y={plotHeight + 20}
                textAnchor="middle"
              >
                {periods[index]?.slice(0, 4)}
              </text>
            ))}

            {ordered.map((s) => (
              <path
                key={s.id}
                className={styles.line}
                d={pathFor(s.values)}
                stroke={seriesColor(s.id)}
                strokeWidth={s.id === 'gdp' ? 2.75 : 2}
              />
            ))}

            {active !== null && (
              <g transform={`translate(${x(active)},0)`}>
                <line className={styles.crosshair} y1={0} y2={plotHeight} />
                {ordered.map((s) => {
                  const value = s.values[active];
                  return value == null ? null : (
                    <circle
                      key={s.id}
                      className={styles.dot}
                      cy={y(value)}
                      r={4.5}
                      fill={seriesColor(s.id)}
                    />
                  );
                })}
              </g>
            )}
          </g>
        </svg>
      )}

      {active !== null && (
        <Tooltip
          x={MARGIN.left + x(active)}
          y={anchorY}
          containerWidth={width}
          title={formatQuarter(periods[active] ?? '')}
          hint="Selecione para analisar este trimestre"
        >
          <TooltipRows rows={tooltipRows} />
        </Tooltip>
      )}
    </figure>
  );
}
