import { describe, expect, it } from 'vitest';
import { makeSnapshot } from '../test/fixtures.ts';
import {
  diffusionAt,
  directionOf,
  meanUntil,
  nominalTtm,
  peakUntil,
  streakAt,
  technicalRecessions,
} from './indicators.ts';

describe('directionOf', () => {
  it('treats values that print as 0,0 as flat', () => {
    expect(directionOf(0.04)).toBe('flat');
    expect(directionOf(-0.04)).toBe('flat');
    expect(directionOf(0.1)).toBe('up');
    expect(directionOf(-0.1)).toBe('down');
  });
});

describe('streakAt', () => {
  it('counts consecutive quarters in the same direction', () => {
    const values = [-1, 0.5, 0.3, 0.8, -0.2];
    expect(streakAt(values, 3)).toEqual({ direction: 'up', length: 3 });
    expect(streakAt(values, 4)).toEqual({ direction: 'down', length: 1 });
  });

  it('stops at gaps', () => {
    expect(streakAt([1, null, 1], 2)).toEqual({ direction: 'up', length: 1 });
    expect(streakAt([1, null], 1)).toBeNull();
  });
});

describe('technicalRecessions', () => {
  it('finds runs of two or more contractions', () => {
    const qoq = [1, -0.5, 0.2, -0.1, -2, -0.3, 0.4, -1, -1];
    expect(technicalRecessions(qoq)).toEqual([
      { start: 3, end: 5 },
      { start: 7, end: 8 },
    ]);
  });

  it('ignores single negative quarters and flat ones', () => {
    expect(technicalRecessions([-1, 0, -1, 0.5])).toEqual([]);
  });
});

describe('peakUntil', () => {
  it('returns the latest maximum up to the index', () => {
    const level = [100, 105, 103, 105, 110];
    expect(peakUntil(level, 3)).toEqual({ index: 3, value: 105 });
    expect(peakUntil(level, 2)).toEqual({ index: 1, value: 105 });
  });
});

describe('aggregates', () => {
  it('measures breadth over the given series', () => {
    const snapshot = makeSnapshot(4, {
      agro: { yoy: [1, 1, 1, -2] },
      extractive: { yoy: [1, 1, 1, 0] },
      manufacturing: { yoy: [1, 1, 1, null] },
    });
    expect(
      diffusionAt(snapshot, ['agro', 'extractive', 'manufacturing', 'trade'], 'yoy', 3),
    ).toEqual({
      growing: 1,
      total: 3,
    });
  });

  it('averages ignoring gaps', () => {
    expect(meanUntil([1, null, 3, 100], 2)).toBe(2);
  });

  it('sums four quarters of nominal GDP', () => {
    const snapshot = makeSnapshot(5, { gdp: { nominal: [1, 2, 3, 4, 5] } });
    expect(nominalTtm(snapshot, 4)).toBe(14);
    expect(nominalTtm(snapshot, 2)).toBeNull();
  });
});
