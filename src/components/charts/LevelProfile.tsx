import { scaleLinear } from 'd3-scale';
import { area, line } from 'd3-shape';
import { useId, useMemo } from 'react';
import type { Values } from '../../data/schema.ts';
import type { Episode } from '../../domain/indicators.ts';
import { formatQuarter, parseQuarter } from '../../domain/quarter.ts';
import { formatNumber, formatPercent } from '../../lib/format.ts';
import { useElementWidth } from '../../lib/useElementWidth.ts';
import { yearTicks } from './axis.ts';
import styles from './Chart.module.css';
import profile from './LevelProfile.module.css';
import { Tooltip, TooltipRows } from './Tooltip.tsx';
import { useCrosshair } from './useCrosshair.ts';

interface LevelProfileProps {
  readonly periods: readonly string[];
  /** Índice de volume com ajuste sazonal (1995 = 100). */
  readonly level: Values;
  readonly qoqSa: Values;
  readonly recessions: readonly Episode[];
  readonly focus: number;
  readonly onFocus: (index: number) => void;
}

const HEIGHT = 248;
const MARGIN = { top: 28, right: 40, bottom: 26, left: 0 };
/** Pontos do índice entre as curvas de nível. */
const CONTOUR_STEP = 20;

/**
 * O nível de atividade desde 1996 desenhado como perfil de terreno: curvas de
 * nível no lugar da grade, recessões técnicas sombreadas e o trimestre em
 * análise marcado. Clicar em um trimestre leva a análise até ele.
 */
export function LevelProfile({
  periods,
  level,
  qoqSa,
  recessions,
  focus,
  onFocus,
}: LevelProfileProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const gradientId = useId();
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

  const { x, y, contours, linePath, areaPath } = useMemo(() => {
    const known = level.filter((v): v is number => v !== null);
    const low = Math.floor(Math.min(...known) / CONTOUR_STEP) * CONTOUR_STEP;
    const high = Math.ceil(Math.max(...known) / CONTOUR_STEP) * CONTOUR_STEP;

    const x = scaleLinear()
      .domain([0, periods.length - 1])
      .range([0, plotWidth]);
    const y = scaleLinear().domain([low, high]).range([plotHeight, 0]);
    const contours = Array.from(
      { length: (high - low) / CONTOUR_STEP + 1 },
      (_, i) => low + i * CONTOUR_STEP,
    );

    const defined = (_: number | null, i: number) => level[i] != null;
    const linePath =
      line<number | null>()
        .defined(defined)
        .x((_, i) => x(i))
        .y((v) => y(v ?? 0))(level) ?? '';
    const areaPath =
      area<number | null>()
        .defined(defined)
        .x((_, i) => x(i))
        .y0(plotHeight)
        .y1((v) => y(v ?? 0))(level) ?? '';

    return { x, y, contours, linePath, areaPath };
  }, [level, periods.length, plotWidth, plotHeight]);

  const { active, bind } = useCrosshair({
    count: periods.length,
    indexAt: (px) => Math.round(x.invert(px)),
    offsetX: MARGIN.left,
    onSelect: onFocus,
  });

  const ticks = useMemo(() => yearTicks(periods, plotWidth, 44), [periods, plotWidth]);
  const focusValue = level[focus] ?? null;
  const shown = active ?? null;
  const shownValue = shown === null ? null : (level[shown] ?? null);
  const firstYear = parseQuarter(periods[0] ?? '1996Q1').year;
  const lastPeriod = periods.at(-1) ?? '';

  return (
    <figure ref={ref} className={`${styles.figure} ${profile.root}`}>
      {width > 0 && (
        <svg
          className={styles.plot}
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Índice de volume do PIB com ajuste sazonal, de ${firstYear} a ${formatQuarter(
            lastPeriod,
            'long',
          )}. Use as setas para percorrer os trimestres e Enter para analisar um deles.`}
          {...bind}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--ink)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {recessions.map((episode) => (
              <g key={episode.start}>
                <rect
                  className={profile.recession}
                  x={x(episode.start - 0.5)}
                  width={Math.max(2, x(episode.end + 0.5) - x(episode.start - 0.5))}
                  y={0}
                  height={plotHeight}
                />
                <line
                  className={profile.recessionEdge}
                  x1={x(episode.start - 0.5)}
                  x2={x(episode.end + 0.5)}
                  y1={0}
                  y2={0}
                />
              </g>
            ))}

            {contours.map((value) => (
              <g key={value} transform={`translate(0,${y(value)})`}>
                <line className={profile.contour} x2={plotWidth} />
                <text className={styles.tick} x={plotWidth + 8} dy="0.32em">
                  {value}
                </text>
              </g>
            ))}

            <path className={profile.area} d={areaPath} fill={`url(#${gradientId})`} />
            <path className={profile.line} d={linePath} pathLength={1} />

            {ticks.map((index) => (
              <text
                key={index}
                className={styles.tick}
                x={x(index)}
                y={plotHeight + 18}
                textAnchor="middle"
              >
                {parseQuarter(periods[index] ?? '').year}
              </text>
            ))}

            {focusValue !== null && (
              <g className={profile.focus} transform={`translate(${x(focus)},0)`}>
                <line y1={y(focusValue)} y2={plotHeight} />
                <circle className={styles.dot} cy={y(focusValue)} r={5} fill="var(--ink)" />
                <text
                  className={profile.focusLabel}
                  y={y(focusValue) - 12}
                  textAnchor={x(focus) > plotWidth - 60 ? 'end' : 'middle'}
                >
                  {formatQuarter(periods[focus] ?? '', 'compact')}
                </text>
              </g>
            )}

            {shown !== null && shownValue !== null && (
              <g transform={`translate(${x(shown)},0)`}>
                <line className={styles.crosshair} y1={0} y2={plotHeight} />
                <circle className={styles.dot} cy={y(shownValue)} r={4.5} fill="var(--ink)" />
              </g>
            )}
          </g>
        </svg>
      )}

      {shown !== null && shownValue !== null && (
        <Tooltip
          x={MARGIN.left + x(shown)}
          y={MARGIN.top + y(shownValue) - 40}
          containerWidth={width}
          title={formatQuarter(periods[shown] ?? '')}
          hint={shown === focus ? 'Trimestre em análise' : 'Selecione para analisar este trimestre'}
        >
          <TooltipRows
            rows={[
              {
                key: 'level',
                label: 'Índice (1995 = 100)',
                value: formatNumber(shownValue),
                color: 'var(--ink)',
                mark: 'line',
              },
              {
                key: 'qoq',
                label: 'Na margem',
                value:
                  qoqSa[shown] == null ? '–' : formatPercent(qoqSa[shown] ?? 0, { signed: true }),
                color: 'transparent',
              },
            ]}
          />
        </Tooltip>
      )}
    </figure>
  );
}
