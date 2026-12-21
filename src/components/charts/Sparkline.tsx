import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import type { Values } from '../../data/schema.ts';

interface SparklineProps {
  readonly values: Values;
  readonly width?: number;
  readonly height?: number;
}

/** Tendência recente de um indicador: linha discreta, com o trimestre atual em destaque. */
export function Sparkline({ values, width = 112, height = 32 }: SparklineProps) {
  const known = values.filter((v): v is number => v !== null);
  if (known.length < 2) return null;

  const pad = 5;
  const x = scaleLinear()
    .domain([0, values.length - 1])
    .range([pad, width - pad]);
  const y = scaleLinear()
    .domain([Math.min(0, ...known), Math.max(0, ...known)])
    .range([height - pad, pad]);
  const path =
    line<number | null>()
      .defined((v) => v !== null)
      .x((_, i) => x(i))
      .y((v) => y(v ?? 0))(values) ?? '';
  const last = values.at(-1);

  return (
    <svg width={width} height={height} aria-hidden="true">
      <line
        x1={pad}
        x2={width - pad}
        y1={y(0)}
        y2={y(0)}
        stroke="var(--rule-strong)"
        strokeWidth={1}
        shapeRendering="crispEdges"
      />
      <path d={path} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeLinejoin="round" />
      {last != null && (
        <circle
          cx={x(values.length - 1)}
          cy={y(last)}
          r={4}
          fill="var(--ink)"
          stroke="var(--paper)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
