import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEW, parseViewState, serializeViewState } from './viewState.ts';

const periods = ['2026Q1', '2026Q2', '2026Q3'];

describe('estado da visualização na URL', () => {
  it('preserva todos os campos na ida e na volta', () => {
    const view = {
      perspective: 'demand',
      measure: 'qoqSa',
      range: '10a',
      hidden: ['imports', 'exports'],
      cycle: 'investment',
      focus: '2026Q1',
    } as const;
    const query = serializeViewState(view);
    expect(query).toBe(
      '?otica=demanda&medida=margem&periodo=10a&ocultar=imports,exports&ciclo=investimento&trimestre=2026T1',
    );
    expect(parseViewState(query, periods)).toEqual(view);
  });

  it('mantém a visualização padrão fora da URL', () => {
    expect(serializeViewState(DEFAULT_VIEW)).toBe('');
  });

  it('volta ao padrão diante de valores desconhecidos ou antigos', () => {
    expect(
      parseViewState(
        '?otica=x&medida=y&periodo=99a&ocultar=foo,agro&ciclo=z&trimestre=1990T1',
        periods,
      ),
    ).toEqual({ ...DEFAULT_VIEW, hidden: ['agro'] });
  });

  it('trata o trimestre mais recente como acompanhar a última divulgação', () => {
    expect(parseViewState('?trimestre=2026T3', periods).focus).toBeNull();
  });
});
