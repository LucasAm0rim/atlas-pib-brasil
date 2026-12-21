import { MEASURES, SERIES_IDS, type Measure, type SeriesId } from './catalog.ts';

/** `null` marca um valor que o IBGE não divulga (como impostos com ajuste sazonal). */
export type Values = readonly (number | null)[];

export type SeriesValues = Readonly<Record<Measure | 'level' | 'nominal', Values>>;

export interface SnapshotMeta {
  readonly source: string;
  /** Tabelas do SIDRA que compõem o snapshot. */
  readonly tables: readonly number[];
  /** Data e hora da coleta, em ISO. */
  readonly fetchedAt: string;
}

export interface Snapshot {
  readonly meta: SnapshotMeta;
  /** Trimestres em ordem cronológica, como `2026Q3`, sempre sem lacunas. */
  readonly periods: readonly string[];
  readonly series: Readonly<Record<SeriesId, SeriesValues>>;
}

const VALUE_KEYS = [...MEASURES, 'level', 'nominal'] as const;
const PERIOD_PATTERN = /^\d{4}Q[1-4]$/;

class SnapshotError extends Error {
  override name = 'SnapshotError';
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isValues = (value: unknown, length: number): value is Values =>
  Array.isArray(value) &&
  value.length === length &&
  value.every((v) => v === null || (typeof v === 'number' && Number.isFinite(v)));

const nextPeriod = (period: string): string => {
  const year = Number(period.slice(0, 4));
  const quarter = Number(period.slice(5));
  return quarter === 4 ? `${year + 1}Q1` : `${year}Q${quarter + 1}`;
};

/**
 * Valida um JSON desconhecido como {@link Snapshot}. Roda na coleta, antes de
 * gravar, e nos testes, sobre o arquivo versionado. Assim, uma resposta com
 * defeito do IBGE nunca chega à página sem aviso.
 */
export function parseSnapshot(input: unknown): Snapshot {
  if (!isRecord(input)) throw new SnapshotError('o snapshot deve ser um objeto');
  const { meta, periods, series } = input;

  if (
    !isRecord(meta) ||
    typeof meta.source !== 'string' ||
    typeof meta.fetchedAt !== 'string' ||
    !Array.isArray(meta.tables)
  ) {
    throw new SnapshotError('bloco meta inválido');
  }

  if (!Array.isArray(periods) || periods.length < 8) {
    throw new SnapshotError('esperados ao menos oito trimestres');
  }
  periods.forEach((period: unknown, index) => {
    if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
      throw new SnapshotError(`período inválido na posição ${index}: ${String(period)}`);
    }
    const previous: unknown = periods[index - 1];
    if (typeof previous === 'string' && nextPeriod(previous) !== period) {
      throw new SnapshotError(`lacuna entre ${previous} e ${period}`);
    }
  });

  if (!isRecord(series)) throw new SnapshotError('series deve ser um objeto');
  for (const id of SERIES_IDS) {
    const values = series[id];
    if (!isRecord(values)) throw new SnapshotError(`série ausente: ${id}`);
    for (const key of VALUE_KEYS) {
      if (!isValues(values[key], periods.length)) {
        throw new SnapshotError(`a série ${id}.${key} deve ter ${periods.length} valores`);
      }
    }
  }

  // O PIB precisa estar completo: todas as visualizações dependem dele.
  const gdp = series.gdp as SeriesValues;
  for (const key of VALUE_KEYS) {
    if (gdp[key].some((v) => v === null)) {
      throw new SnapshotError(`gdp.${key} tem lacunas`);
    }
  }

  return input as unknown as Snapshot;
}
