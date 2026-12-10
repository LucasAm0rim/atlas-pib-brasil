import type { CSSProperties, ReactNode } from 'react';
import styles from './Chart.module.css';

interface TooltipProps {
  /** Anchor x in px, relative to the figure. */
  readonly x: number;
  readonly y: number;
  readonly containerWidth: number;
  readonly title: string;
  readonly children?: ReactNode;
  readonly hint?: string;
}

const OFFSET = 14;
const WIDTH_ESTIMATE = 224;

/** Sits beside the anchor and flips to the other side near the right edge. */
export function Tooltip({ x, y, containerWidth, title, children, hint }: TooltipProps) {
  const flip = x + OFFSET + WIDTH_ESTIMATE > containerWidth;
  const style: CSSProperties = {
    transform: `translate(${flip ? `calc(${x - OFFSET}px - 100%)` : `${x + OFFSET}px`}, ${Math.max(0, y)}px)`,
  };

  return (
    <div className={styles.tooltip} style={style} aria-hidden="true">
      <p className={styles.tooltipTitle}>{title}</p>
      {children}
      {hint && <p className={styles.tooltipHint}>{hint}</p>}
    </div>
  );
}

interface TooltipRow {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly color: string;
  readonly mark?: 'line' | 'square';
  readonly total?: boolean;
}

export function TooltipRows({ rows }: { readonly rows: readonly TooltipRow[] }) {
  return (
    <dl className={styles.tooltipRows}>
      {rows.map((row) => (
        <div key={row.key} className={row.total ? styles.tooltipTotal : undefined}>
          <dt>
            <span
              className={row.mark === 'line' ? styles.swatchLine : styles.swatch}
              style={{ '--swatch': row.color } as CSSProperties}
            />
            <span className={styles.tooltipLabel}>{row.label}</span>
          </dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
