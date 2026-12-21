import { describe, expect, it } from 'vitest';
import { formatNumber, formatPercent, formatPoints, formatTrillions, MINUS } from './format.ts';

describe('format', () => {
  it('usa vírgula decimal e sinal de menos tipográfico', () => {
    expect(formatPercent(1.1)).toBe('1,1%');
    expect(formatPercent(-0.4)).toBe(`${MINUS}0,4%`);
    expect(formatNumber(1234.56, { digits: 2 })).toBe('1.234,56');
  });

  it('só põe sinal nos positivos quando pedido', () => {
    expect(formatPercent(2, { signed: true })).toBe('+2,0%');
    expect(formatPercent(0, { signed: true })).toBe('0,0%');
  });

  it('nunca exibe zero negativo', () => {
    expect(formatPercent(-0.04)).toBe('0,0%');
    expect(formatPercent(-0.04, { signed: true })).toBe('0,0%');
  });

  it('exibe pontos percentuais com sinal por padrão', () => {
    expect(formatPoints(0.32)).toBe('+0,3\u00a0p.p.');
    expect(formatPoints(-1.26)).toBe(`${MINUS}1,3\u00a0p.p.`);
    expect(formatPoints(0.3, { signed: false })).toBe('0,3\u00a0p.p.');
  });

  it('converte R$ milhões em trilhões', () => {
    expect(formatTrillions(12_745_300)).toBe('R$\u00a012,7\u00a0tri');
  });
});
