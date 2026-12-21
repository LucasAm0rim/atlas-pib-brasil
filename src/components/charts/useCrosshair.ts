import {
  useCallback,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

interface Options {
  /** Número de posições selecionáveis no eixo x. */
  readonly count: number;
  /** Converte a distância x do ponteiro (px, relativa à área do gráfico) em posição. */
  readonly indexAt: (x: number) => number;
  /** Borda esquerda da área do gráfico dentro do SVG. */
  readonly offsetX?: number;
  readonly onSelect?: (index: number) => void;
}

/**
 * Inspeção por mouse, toque e teclado para gráficos com eixo x.
 * As setas andam um trimestre; Page Up e Page Down, um ano; Home e End vão às
 * pontas; Enter seleciona e Escape limpa. Assim, todo tooltip pode ser aberto
 * sem o mouse.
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
    // Clicar não deve deixar o anel de foco do teclado; o Tab continua focando o gráfico.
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
