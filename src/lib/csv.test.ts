import { describe, expect, it } from 'vitest';
import { toCsv } from './csv.ts';

describe('toCsv', () => {
  it('grava decimais em pt-BR, ponto e vírgula e BOM', () => {
    expect(
      toCsv([
        ['Trimestre', 'PIB'],
        ['3º tri 2026', -0.4],
        ['x', null],
      ]),
    ).toBe('﻿Trimestre;PIB\r\n3º tri 2026;-0,4\r\nx;\r\n');
  });

  it('põe entre aspas as células que contêm separadores', () => {
    expect(toCsv([['a;b', 'say "hi"']])).toBe('﻿"a;b";"say ""hi"""\r\n');
  });
});
