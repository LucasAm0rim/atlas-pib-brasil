/**
 * Downloads the quarterly National Accounts from IBGE's SIDRA API and writes
 * `src/data/snapshot.json`, the only data source of the dashboard.
 *
 *   npm run data:fetch
 *
 * The snapshot is committed so builds are deterministic and the page never
 * depends on SIDRA being up. `.github/workflows/refresh-data.yml` runs this
 * weekly and commits the result when IBGE publishes a new quarter or revises
 * the series (revisions are routine in quarterly accounts).
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SERIES, SERIES_IDS, type Measure, type SeriesId } from '../src/data/catalog.ts';
import { parseSnapshot, type Snapshot } from '../src/data/schema.ts';

const API = 'https://apisidra.ibge.gov.br/values';
const OUTPUT = fileURLToPath(new URL('../src/data/snapshot.json', import.meta.url));

type Target = Measure | 'level' | 'nominal';

/** SIDRA table → variable code → field of the snapshot it fills. */
const SOURCES = [
  {
    table: 5932, // Taxa de variação do índice de volume trimestral
    variables: { 6564: 'qoqSa', 6561: 'yoy', 6562: 'ttm', 6563: 'ytd' },
  },
  {
    table: 1621, // Série encadeada do índice de volume trimestral com ajuste sazonal (1995 = 100)
    variables: { 584: 'level' },
  },
  {
    table: 1846, // Valores a preços correntes (R$ milhões)
    variables: { 585: 'nominal' },
  },
] as const satisfies readonly { table: number; variables: Record<number, Target> }[];

interface SidraRow {
  V: string;
  D2C: string; // variable
  D3C: string; // period, e.g. 202603
  D4C: string; // classification 11255 category
}

const codeToSeries = new Map<string, SeriesId>(
  SERIES_IDS.map((id) => [String(SERIES[id].ibgeCode), id]),
);

async function fetchJson(url: string, attempts = 3): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt >= attempts) throw error;
      const wait = 2 ** attempt * 1000;
      console.warn(`  attempt ${attempt} failed (${String(error)}); retrying in ${wait} ms`);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

/** SIDRA encodes unavailable cells as "-", "..", "...", or "X". */
const parseValue = (raw: string): number | null => {
  const value = Number(raw);
  return raw.trim() !== '' && Number.isFinite(value) ? value : null;
};

const toPeriodKey = (sidraPeriod: string) => `${sidraPeriod.slice(0, 4)}Q${sidraPeriod.slice(5)}`;

async function main() {
  const cells = new Map<string, number | null>(); // `${series}|${target}|${period}`
  const periodSet = new Set<string>();

  for (const { table, variables } of SOURCES) {
    const url = `${API}/t/${table}/n1/all/v/${Object.keys(variables).join(',')}/p/all/c11255/all?formato=json`;
    console.log(`→ SIDRA ${table}`);
    const payload = await fetchJson(url);
    if (!Array.isArray(payload) || payload.length < 2) {
      throw new Error(`unexpected payload from table ${table}`);
    }

    // The first row is the header dictionary.
    for (const row of payload.slice(1) as SidraRow[]) {
      const id = codeToSeries.get(row.D4C);
      const target = (variables as Record<string, Target | undefined>)[row.D2C];
      if (!id || !target) continue;

      const period = toPeriodKey(row.D3C);
      // Only volume tables define the time axis; nominal values reach back further.
      if (table === 5932) periodSet.add(period);
      cells.set(`${id}|${target}|${period}`, parseValue(row.V));
    }
  }

  const targets: Target[] = ['qoqSa', 'yoy', 'ttm', 'ytd', 'level', 'nominal'];
  const isGdpComplete = (period: string) =>
    targets.every((target) => (cells.get(`gdp|${target}|${period}`) ?? null) !== null);

  // The first published quarter has no quarter-on-quarter rate (there is no
  // predecessor in the series). Start the axis at the first complete GDP quarter.
  const allPeriods = [...periodSet].sort();
  const periods = allPeriods.slice(allPeriods.findIndex(isGdpComplete));

  const series = Object.fromEntries(
    SERIES_IDS.map((id) => [
      id,
      Object.fromEntries(
        targets.map((target) => [
          target,
          periods.map((period) => cells.get(`${id}|${target}|${period}`) ?? null),
        ]),
      ),
    ]),
  );

  const snapshot: Snapshot = parseSnapshot({
    meta: {
      source: 'IBGE, Contas Nacionais Trimestrais (SIDRA)',
      tables: SOURCES.map((s) => s.table),
      fetchedAt: new Date().toISOString(),
    },
    periods,
    series,
  });

  await writeFile(OUTPUT, formatSnapshot(snapshot));
  console.log(
    `✓ ${periods.length} quarters (${periods[0]} → ${periods.at(-1)}) written to ${OUTPUT}`,
  );
}

/** One array per line: compact, yet revisions show up as readable diffs. */
function formatSnapshot(snapshot: Snapshot): string {
  return (
    JSON.stringify(snapshot, null, 2).replace(
      /\[\s+([^\]{}]*?)\s+\]/g,
      (_, body: string) => `[${body.replace(/\s+/g, ' ')}]`,
    ) + '\n'
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
