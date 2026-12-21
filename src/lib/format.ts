/**
 * Formatação de números em pt-BR. Negativos usam o sinal de menos tipográfico
 * (U+2212), que tem a largura de `+` e mantém as colunas alinhadas.
 */
export const MINUS = '−';
/** Mantém o valor e a unidade na mesma linha. */
export const NBSP = '\u00a0';

const formatters = new Map<number, Intl.NumberFormat>();

function decimal(digits: number): Intl.NumberFormat {
  let formatter = formatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(digits, formatter);
  }
  return formatter;
}

interface Options {
  /** Põe `+` antes dos valores positivos. */
  readonly signed?: boolean;
  readonly digits?: number;
}

/** Arredonda antes, para que -0,04 apareça como `0,0`, e não `−0,0`. */
function signedNumber(value: number, { signed = false, digits = 1 }: Options): string {
  const rounded = Number(value.toFixed(digits));
  const body = decimal(digits).format(Math.abs(rounded));
  if (rounded < 0) return `${MINUS}${body}`;
  if (signed && rounded > 0) return `+${body}`;
  return body;
}

export const formatNumber = (value: number, options: Options = {}): string =>
  signedNumber(value, options);

export const formatPercent = (value: number, options: Options = {}): string =>
  `${signedNumber(value, options)}%`;

/** Pontos percentuais, para diferenças entre taxas e para contribuições. */
export const formatPoints = (value: number, options: Options = {}): string =>
  `${signedNumber(value, { signed: true, ...options })}${NBSP}p.p.`;

/** O IBGE divulga os preços correntes em R$ milhões. */
export const formatTrillions = (millions: number): string =>
  `R$${NBSP}${decimal(1).format(millions / 1_000_000)}${NBSP}tri`;

export const formatMaybe = (value: number | null, format: (v: number) => string, empty = '–') =>
  value === null ? empty : format(value);
