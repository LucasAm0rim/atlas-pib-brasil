import { describe, expect, it } from 'vitest';
import { formatQuarter, parseQuarter, yearAgo } from './quarter.ts';

describe('trimestre', () => {
  it('interpreta as chaves do snapshot', () => {
    expect(parseQuarter('2026Q3')).toEqual({ year: 2026, quarter: 3 });
    expect(() => parseQuarter('2026-3')).toThrow(RangeError);
  });

  it('formata em três tamanhos', () => {
    expect(formatQuarter('2026Q3', 'compact')).toBe('3T26');
    expect(formatQuarter('2026Q3', 'short')).toBe('3º tri 2026');
    expect(formatQuarter('2026Q3', 'long')).toBe('3º trimestre de 2026');
  });

  it('recua um ano', () => {
    expect(yearAgo('2026Q1')).toBe('2025Q1');
  });
});
