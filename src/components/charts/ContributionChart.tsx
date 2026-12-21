import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { SERIES } from '../../data/catalog.ts';
import type { ContributionId, ContributionRow } from '../../domain/contributions.ts';
import { formatQuarter } from '../../domain/quarter.ts';
import { formatNumber, formatPercent, formatPoints } from '../../lib/format.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import { yearTicks } from './axis.ts';
import styles from './Chart.module.css';
import { seriesColor } from './colors.ts';
import { Tooltip, TooltipRows } from './Tooltip.tsx';
import { useCrosshair } from './useCrosshair.ts';

interface ContributionChartProps {
  readonly rows: readonly ContributionRow[];
  readonly residualLabel: string;
  readonly onSelect: (period: string) => void;
}

const HEIGHT = 320;
const MARGIN = { top: 12, right: 12, bottom: 28, left: 44 };
const MAX_BAR = 24;
/** Espaço entre os segmentos empilhados. */
const GAP = 2;
const RADIUS = 4;

interface Segment {
  readonly id: ContributionId;
  readonly top: number;
  readonly bottom: number;
  /** O segmento mais distante da linha de base recebe a ponta arredondada. */
  readonly outer: boolean;
  readonly up: boolean;
}

/** Partes positivas se empilham para cima a partir do zero; negativas, para baixo. */
function stack(row: ContributionRow, y: (v: number) => number): Segment[] {
  const segments: Segment[] = [];
  for (const up of [true, false]) {
    const parts = row.parts.filter((p) => (up ? p.value > 0 : p.value < 0));
    let edge = 0;
    parts.forEach((part, i) => {
      const next = edge + part.value;
      const [from, to] = [y(edge), y(next)];
      // Todos os segmentos, menos o primeiro, deixam um espaço do lado da linha de base.
      const inset = i === 0 ? 0 : GAP;
      const top = up ? to : from + inset;
      const bottom = up ? from - inset : to;
      if (bottom - top > 0.5) {
        segments.push({ id: part.id, top, bottom, outer: i === parts.length - 1, up });
      }
      edge = next;
    });
  }
  return segments;
}

/** Barra arredondada só na ponta do dado; o lado da linha de base fica reto. */
function barPath(x: number, width: number, { top, bottom, outer, up }: Segment): string {
  const r = outer ? Math.min(RADIUS, width / 2, bottom - top) : 0;
  const right = x + width;
  if (r <= 0) return `M${x},${top}H${right}V${bottom}H${x}Z`;
  return up
    ? `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${right - r}Q${right},${top} ${right},${top + r}V${bottom}Z`
    : `M${x},${top}H${right}V${bottom - r}Q${right},${bottom} ${right - r},${bottom}H${x + r}Q${x},${bottom} ${x},${bottom - r}Z`;
}

export function ContributionChart({ rows, residualLabel, onSelect }: ContributionChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const periods = useMemo(() => rows.map((row) => row.period), [rows]);

  const { x, y, barWidth } = useMemo(() => {
    let low = 0;
    let high = 0;
    for (const row of rows) {
      const up = row.parts.reduce((s, p) => s + Math.max(0, p.value), 0);
      const down = row.parts.reduce((s, p) => s + Math.min(0, p.value), 0);
      low = Math.min(low, down, row.total);
      high = Math.max(high, up, row.total);
    }
    const x = scaleBand().domain(periods).range([0, plotWidth]).padding(0.3);
    const y = scaleLinear().domain([low, high]).range([plotHeight, 0]).nice(6);
    return { x, y, barWidth: Math.min(MAX_BAR, x.bandwidth()) };
  }, [rows, periods, plotWidth, plotHeight]);

  const step = x.step();
  const { active, bind } = useCrosshair({
    count: rows.length,
    indexAt: (px) => Math.floor(px / step),
    offsetX: MARGIN.left,
    onSelect: (index) => {
      const period = periods[index];
      if (period) onSelect(period);
    },
  });

  const yTicks = y.ticks(6);
  const xTicks = useMemo(() => yearTicks(periods, plotWidth), [periods, plotWidth]);
  const center = (period: string) => (x(period) ?? 0) + x.bandwidth() / 2;
  const activeRow = active === null ? undefined : rows[active];
  const labelOf = (id: ContributionId) => (id === 'residual' ? residualLabel : SERIES[id].short);

  return (
    <figure ref={ref} className={styles.figure}>
      {width > 0 && (
        <svg
          className={styles.plot}
          width={width}
          height={HEIGHT}
          role="img"
          aria-label="Contribuição de cada componente, em pontos percentuais, para o crescimento interanual do PIB. Use as setas para percorrer os trimestres."
          {...bind}
        >
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {activeRow && (
              <rect
                x={(x(activeRow.period) ?? 0) - (step - x.bandwidth()) / 2}
                width={step}
                height={plotHeight}
                fill="var(--wash)"
                rx={RADIUS}
              />
            )}

            {yTicks.map((tick) => (
              <g key={tick} transform={`translate(0,${y(tick)})`}>
                <line className={tick === 0 ? styles.baseline : styles.grid} x2={plotWidth} />
                <text className={styles.tick} x={-10} dy="0.32em" textAnchor="end">
                  {formatNumber(tick, { signed: true, digits: Number.isInteger(tick) ? 0 : 1 })}
                </text>
              </g>
            ))}

            {xTicks.map((index) => {
              const period = periods[index];
              return period ? (
                <text
                  key={period}
                  className={styles.tick}
                  x={center(period)}
                  y={plotHeight + 20}
                  textAnchor="middle"
                >
                  {period.slice(0, 4)}
                </text>
              ) : null;
            })}

            {rows.map((row) => {
              const left = center(row.period) - barWidth / 2;
              return (
                <g key={row.period}>
                  {stack(row, y).map((segment) => (
                    <path
                      key={segment.id}
                      d={barPath(left, barWidth, segment)}
                      fill={seriesColor(segment.id)}
                    />
                  ))}
                  {/* Crescimento do PIB: traço com contorno, legível sobre qualquer segmento. */}
                  <line
                    x1={left - 3}
                    x2={left + barWidth + 3}
                    y1={y(row.total)}
                    y2={y(row.total)}
                    stroke="var(--paper)"
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <line
                    x1={left - 3}
                    x2={left + barWidth + 3}
                    y1={y(row.total)}
                    y2={y(row.total)}
                    stroke="var(--ink)"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        </svg>
      )}

      {activeRow && (
        <Tooltip
          x={MARGIN.left + center(activeRow.period) + barWidth / 2}
          y={MARGIN.top + y(Math.max(0, activeRow.total)) - 30}
          containerWidth={width}
          title={formatQuarter(activeRow.period)}
          hint="Selecione para analisar este trimestre"
        >
          <TooltipRows
            rows={[
              ...activeRow.parts.map((part) => ({
                key: part.id,
                label: labelOf(part.id),
                value: formatPoints(part.value),
                color: seriesColor(part.id),
              })),
              {
                key: 'total',
                label: 'PIB, interanual',
                value: formatPercent(activeRow.total, { signed: true }),
                color: 'var(--ink)',
                mark: 'line' as const,
                total: true,
              },
            ]}
          />
        </Tooltip>
      )}
    </figure>
  );
}
