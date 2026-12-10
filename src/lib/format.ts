/**
 * Number formatting for pt-BR. Negative values use the typographic minus sign
 * (U+2212), which has the width of `+` and keeps signed columns aligned.
 */
export const MINUS = '−';
/** Keeps a value and its unit on the same line. */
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
  /** Prefix positive values with `+`. */
  readonly signed?: boolean;
  readonly digits?: number;
}

/** Rounds first, so -0.04 prints as `0,0` rather than `−0,0`. */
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

/** Percentage points, for differences between rates and for contributions. */
export const formatPoints = (value: number, options: Options = {}): string =>
  `${signedNumber(value, { signed: true, ...options })}${NBSP}p.p.`;

/** IBGE publishes current prices in R$ millions. */
export const formatTrillions = (millions: number): string =>
  `R$${NBSP}${decimal(1).format(millions / 1_000_000)}${NBSP}tri`;

export const formatMaybe = (value: number | null, format: (v: number) => string, empty = '–') =>
  value === null ? empty : format(value);
