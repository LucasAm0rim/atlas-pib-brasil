import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEW, parseViewState, serializeViewState } from './viewState.ts';

const periods = ['2026Q1', '2026Q2', '2026Q3'];

describe('view state in the URL', () => {
  it('round-trips every field', () => {
    const view = {
      perspective: 'demand',
      measure: 'qoqSa',
      range: '10a',
      hidden: ['imports', 'exports'],
      focus: '2026Q1',
    } as const;
    const query = serializeViewState(view);
    expect(query).toBe(
      '?otica=demanda&medida=margem&periodo=10a&ocultar=imports,exports&trimestre=2026T1',
    );
    expect(parseViewState(query, periods)).toEqual(view);
  });

  it('keeps the default view out of the URL', () => {
    expect(serializeViewState(DEFAULT_VIEW)).toBe('');
  });

  it('falls back to defaults for unknown or stale values', () => {
    expect(
      parseViewState('?otica=x&medida=y&periodo=99a&ocultar=foo,agro&trimestre=1990T1', periods),
    ).toEqual({ ...DEFAULT_VIEW, hidden: ['agro'] });
  });

  it('treats the latest quarter as following the latest release', () => {
    expect(parseViewState('?trimestre=2026T3', periods).focus).toBeNull();
  });
});
