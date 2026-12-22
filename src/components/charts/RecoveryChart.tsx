import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useMemo } from 'react';
import type { CycleId, Recovery } from '../../domain/cycles.ts';
import { parseQuarter } from '../../domain/quarter.ts';
import { formatNumber } from '../../lib/format.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import styles from './Chart.module.css';
import { cycleColor, isMainCycle } from './colors.ts';
import { Tooltip, TooltipRows } from './Tooltip.tsx';
import { useCrosshair } from './useCrosshair.ts';

interface RecoveryChartProps {
  readonly cycles: readonly Recovery[];
  readonly label: string;
}

const HEIGHT = 340;
const MARGIN = { top: 14, right: 64, bottom: 42, left: 44 };
/** Dez anos depois do pico: cabe a recuperação mais longa da série. */
const HORIZON = 40;
const LABEL_GAP = 14;

const peakYear = (cycle: Recovery) => parseQuarter(cycle.peak).year;

/** Afasta rótulos que cairiam um sobre o outro na borda direita. */
function spread(items: { readonly id: CycleId; readonly y: number }[]) {
  const placed = new Map<CycleId, number>();
  let previous = -Infinity;
  for (const item of [...items].sort((a, b) => a.y - b.y)) {
    const y = Math.max(item.y, previous + LABEL_GAP);
    placed.set(item.id, y);
    previous = y;
  }
  return placed;
}

/**
 * Recuperações comparadas: cada linha começa no pico de um ciclo (= 100) e mostra
 * a série nos trimestres seguintes. Quem cruza a linha de 100 voltou ao pico.
 */
export function RecoveryChart({ cycles, label }: RecoveryChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

  const { x, y, shown } = useMemo(() => {
    const shown = cycles.map((cycle) => ({ cycle, path: cycle.path.slice(0, HORIZON + 1) }));
    // Os ciclos principais definem a escala; os antigos podem sair do quadro por cima.
    const values = shown.flatMap(({ cycle, path }) => (isMainCycle(cycle.id) ? path : []));
    const all = values.length ? values : shown.flatMap(({ path }) => path);
    const x = scaleLinear().domain([0, HORIZON]).range([0, plotWidth]);
    const y = scaleLinear()
      .domain([Math.min(98, ...all), Math.max(102, ...all)])
      .range([plotHeight, 0])
      .nice(6);
    return { x, y, shown };
  }, [cycles, plotWidth, plotHeight]);

  const { active, bind } = useCrosshair({
    count: HORIZON + 1,
    indexAt: (px) => Math.round(x.invert(px)),
    offsetX: MARGIN.left,
  });

  const draw = line<number>()
    .x((_, quarter) => x(quarter))
    .y((value) => y(value));
  const top = y.domain()[1] ?? 100;
  const visible = (path: readonly number[]) => {
    const exit = path.findIndex((value) => value > top);
    return exit < 0 ? path : path.slice(0, exit);
  };

  const ordered = [...shown].sort(
    (a, b) => Number(isMainCycle(a.cycle.id)) - Number(isMainCycle(b.cycle.id)),
  );
  const ends = shown.flatMap(({ cycle, path }) => {
    const value = path.at(-1);
    return isMainCycle(cycle.id) && value !== undefined ? [{ id: cycle.id, y: y(value) }] : [];
  });
  const labels = spread(ends);
  const xTicks =
    plotWidth < 420 ? [0, 8, 16, 24, 32, 40] : [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40];

  return (
    <figure ref={ref} className={styles.figure}>
      {width > 0 && (
        <svg
          className={styles.plot}
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${label}: nível nos trimestres seguintes ao pico de cada ciclo, com o pico igual a 100. Use as setas para percorrer os trimestres.`}
          {...bind}
        >
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {y.ticks(6).map((tick) => (
              <g key={tick} transform={`translate(0,${y(tick)})`}>
                <line className={tick === 100 ? styles.baseline : styles.grid} x2={plotWidth} />
                <text className={styles.tick} x={-10} dy="0.32em" textAnchor="end">
                  {formatNumber(tick, { digits: 0 })}
                </text>
              </g>
            ))}
            {xTicks.map((tick) => (
              <text
                key={tick}
                className={styles.tick}
                x={x(tick)}
                y={plotHeight + 18}
                textAnchor="middle"
              >
                {tick}
              </text>
            ))}
            <text className={styles.tick} x={plotWidth / 2} y={plotHeight + 36} textAnchor="middle">
              Trimestres desde o pico
            </text>

            {ordered.map(({ cycle, path }) => (
              <path
                key={cycle.id}
                className={styles.line}
                d={draw(visible(path)) ?? ''}
                stroke={cycleColor(cycle.id)}
                strokeOpacity={isMainCycle(cycle.id) ? 1 : 0.45}
                style={{ strokeWidth: isMainCycle(cycle.id) ? 2.25 : 1.25 }}
              />
            ))}

            {shown.map(({ cycle, path }) => {
              if (!isMainCycle(cycle.id) || path.length === 0) return null;
              const end = x(path.length - 1);
              return (
                <g key={cycle.id}>
                  {cycle.quarters !== null && cycle.quarters > 0 && cycle.quarters <= HORIZON && (
                    <circle
                      className={styles.dot}
                      cx={x(cycle.quarters)}
                      cy={y(path[cycle.quarters] ?? 100)}
                      r={4.5}
                      fill={cycleColor(cycle.id)}
                    />
                  )}
                  <text
                    className={styles.endLabel}
                    x={end + 8}
                    y={labels.get(cycle.id)}
                    dy="0.32em"
                  >
                    {peakYear(cycle)}
                  </text>
                </g>
              );
            })}

            {active !== null && (
              <line
                className={styles.crosshair}
                x1={x(active)}
                x2={x(active)}
                y1={0}
                y2={plotHeight}
              />
            )}
          </g>
        </svg>
      )}

      {active !== null && (
        <Tooltip
          x={MARGIN.left + x(active)}
          y={MARGIN.top}
          containerWidth={width}
          title={
            active === 0
              ? 'No pico'
              : `${active} ${active === 1 ? 'trimestre' : 'trimestres'} depois`
          }
        >
          <TooltipRows
            rows={shown.flatMap(({ cycle, path }) => {
              const value = path[active];
              return value === undefined
                ? []
                : [
                    {
                      key: cycle.id,
                      label: `Pico de ${peakYear(cycle)}`,
                      value: formatNumber(value),
                      color: cycleColor(cycle.id),
                      mark: 'line' as const,
                    },
                  ];
            })}
          />
        </Tooltip>
      )}
    </figure>
  );
}
