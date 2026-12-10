import {
  useCallback,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

interface Options {
  /** Number of selectable positions along the x axis. */
  readonly count: number;
  /** Maps a pointer x offset (px, relative to the plot area) to a position. */
  readonly indexAt: (x: number) => number;
  /** Left edge of the plot area inside the SVG. */
  readonly offsetX?: number;
  readonly onSelect?: (index: number) => void;
}

/**
 * Hover, touch and keyboard inspection for charts laid out along an x axis.
 * Arrow keys move one quarter, Page keys one year, Home/End jump to the
 * edges, Enter selects and Escape clears, so every tooltip is reachable
 * without a pointer.
 */
export function useCrosshair({ count, indexAt, offsetX = 0, onSelect }: Options) {
  const [active, setActive] = useState<number | null>(null);
  const clamp = useCallback((i: number) => Math.min(count - 1, Math.max(0, i)), [count]);

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setActive(clamp(indexAt(event.clientX - rect.left - offsetX)));
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const from = active ?? count - 1;
    const moves: Record<string, number> = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      PageUp: from - 4,
      PageDown: from + 4,
      Home: 0,
      End: count - 1,
    };
    const target = moves[event.key];
    if (target !== undefined) {
      event.preventDefault();
      setActive(active === null ? from : clamp(target));
    } else if ((event.key === 'Enter' || event.key === ' ') && active !== null && onSelect) {
      event.preventDefault();
      onSelect(active);
    } else if (event.key === 'Escape') {
      setActive(null);
    }
  };

  const bind = {
    tabIndex: 0,
    onPointerMove,
    onPointerDown: onPointerMove,
    // Pointer clicks shouldn't leave the keyboard focus ring behind; Tab still focuses the chart.
    onMouseDown: (event: MouseEvent<SVGSVGElement>) => {
      event.preventDefault();
    },
    onPointerLeave: () => {
      setActive(null);
    },
    onBlur: () => {
      setActive(null);
    },
    onKeyDown,
    onClick: () => {
      if (active !== null) onSelect?.(active);
    },
  };

  return { active, bind };
}
