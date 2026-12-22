import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useMemo } from 'react';
import { formatQuarter } from '../../domain/quarter.ts';
import { formatNumber, formatPercent } from '../../lib/format.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import { yearTicks } from './axis.ts';
import styles from './Chart.module.css';
import { Tooltip, TooltipRows } from './Tooltip.tsx';
import { useCrosshair } from './useCrosshair.ts';

interface RateChartProps {
  readonly periods: readonly string[];
  readonly values: readonly (number | null)[];
  readonly label: string;
  readonly onSelect: (index: number) => void;
}

const HEIGHT = 300;
const MARGIN = { top: 26, right: 44, bottom: 28, left: 44 };

/** Uma taxa ao longo do tempo, com o máximo e o último valor anotados. */
export function RateChart({ periods, values, label, onSelect }: RateChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

  const { x, y, path, peak } = useMemo(() => {
    const known = values.flatMap((value, index) => (value === null ? [] : [{ value, index }]));
    const all = known.map((point) => point.value);
    const x = scaleLinear()
      .domain([0, Math.max(1, periods.length - 1)])
      .range([0, plotWidth]);
    const y = scaleLinear()
      .domain([Math.min(...all), Math.max(...all)])
      .range([plotHeight, 0])
      .nice(5);
    const path =
      line<number | null>()
        .defined((value) => value !== null)
        .x((_, index) => x(index))
        .y((value) => y(value ?? 0))(values) ?? '';
    const peak = known.reduce<(typeof known)[number] | null>(
      (best, point) => (best === null || point.value > best.value ? point : best),
      null,
    );
    return { x, y, path, peak };
  }, [periods.length, values, plotWidth, plotHeight]);

  const { active, bind } = useCrosshair({
    count: periods.length,
    indexAt: (px) => Math.round(x.invert(px)),
    offsetX: MARGIN.left,
    onSelect,
  });

  const last = periods.length - 1;
  const lastValue = values[last] ?? null;
  const activeValue = active === null ? null : (values[active] ?? null);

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
            {y.ticks(5).map((tick) => (
              <g key={tick} transform={`translate(0,${y(tick)})`}>
                <line className={styles.grid} x2={plotWidth} />
                <text className={styles.tick} x={-10} dy="0.32em" textAnchor="end">
                  {formatPercent(tick, { digits: 0 })}
                </text>
              </g>
            ))}
            {yearTicks(periods, plotWidth, 44).map((index) => (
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
            <path className={styles.line} d={path} stroke="var(--series-3)" />

            {peak && peak.index !== last && (
              <g transform={`translate(${x(peak.index)},${y(peak.value)})`}>
                <circle className={styles.dot} r={4} fill="var(--series-3)" />
                <text className={styles.endLabel} y={-12} textAnchor="middle">
                  {formatPercent(peak.value)}
                </text>
              </g>
            )}
            {lastValue !== null && (
              <g transform={`translate(${x(last)},${y(lastValue)})`}>
                <circle className={styles.dot} r={4} fill="var(--series-3)" />
                <text className={styles.endLabel} x={8} dy="0.32em">
                  {formatNumber(lastValue)}%
                </text>
              </g>
            )}
            {active !== null && activeValue !== null && (
              <g transform={`translate(${x(active)},0)`}>
                <line className={styles.crosshair} y2={plotHeight} />
                <circle className={styles.dot} cy={y(activeValue)} r={4.5} fill="var(--series-3)" />
              </g>
            )}
          </g>
        </svg>
      )}

      {active !== null && activeValue !== null && (
        <Tooltip
          x={MARGIN.left + x(active)}
          y={MARGIN.top + y(activeValue) - 30}
          containerWidth={width}
          title={formatQuarter(periods[active] ?? '')}
          hint="Selecione para analisar este trimestre"
        >
          <TooltipRows
            rows={[
              {
                key: 'rate',
                label: 'Investimento / PIB',
                value: formatPercent(activeValue),
                color: 'var(--series-3)',
                mark: 'line',
              },
            ]}
          />
        </Tooltip>
      )}
    </figure>
  );
}
