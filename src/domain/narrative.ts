/**
 * Transforma os números de um trimestre nas frases que um analista escreveria.
 * Toda afirmação é calculada a partir do snapshot: quando o IBGE divulga um
 * trimestre novo, o texto muda junto.
 */
import {
  ACTIVITIES,
  COMPONENTS,
  SERIES,
  type Perspective,
  type SeriesId,
} from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { formatPercent, formatPoints } from '../lib/format.ts';
import { contributionAt, type ContributionPart } from './contributions.ts';
import {
  carryOverAt,
  diffusionAt,
  directionOf,
  meanUntil,
  peakUntil,
  streakAt,
  technicalRecessions,
} from './indicators.ts';
import { formatQuarter, parseQuarter, yearAgo } from './quarter.ts';

const COUNT = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const ORDINAL = [
  '',
  'primeira',
  'segunda',
  'terceira',
  'quarta',
  'quinta',
  'sexta',
  'sétima',
  'oitava',
  'nona',
  'décima',
];

/** No feminino, para concordar com "alta" e "queda". */
const count = (n: number) => COUNT[n] ?? String(n);
const ordinal = (n: number) => ORDINAL[n] ?? `${n}ª`;

const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase('pt-BR') + text.slice(1);
const nameOf = (id: SeriesId) => lowerFirst(SERIES[id].label);
/** "a indústria", "os serviços" */
const articleName = (id: SeriesId) => `${SERIES[id].article} ${nameOf(id)}`;
/** "da indústria", "dos serviços": `de` contraído com o artigo da série. */
const ofName = (id: SeriesId) => `d${SERIES[id].article} ${nameOf(id)}`;
const isPlural = (id: SeriesId) => SERIES[id].article.endsWith('s');

/** "a", "a e b", "a, b e c" */
const joinList = (items: readonly string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;

const percent = (value: number) => formatPercent(Math.abs(value));

export interface Headline {
  readonly title: string;
  readonly lede: string;
}

export function buildHeadline(snapshot: Snapshot, index: number): Headline {
  const gdp = snapshot.series.gdp;
  const period = snapshot.periods[index];
  const qoq = gdp.qoqSa[index];
  const yoy = gdp.yoy[index];
  const ttm = gdp.ttm[index];
  if (period === undefined || qoq == null || yoy == null || ttm == null) {
    throw new RangeError(`sem dados do PIB na posição ${index}`);
  }

  const when = `no ${formatQuarter(period, 'long')}`;
  const streak = streakAt(gdp.qoqSa, index);
  const before = streakAt(gdp.qoqSa, index - 1);
  const peak = peakUntil(gdp.level, index);
  const isRecord = peak?.index === index && index > 0;

  let title: string;
  switch (streak?.direction) {
    case 'down':
      if (streak.length === 2) {
        title = `PIB recua ${percent(qoq)} ${when} e o país entra em recessão técnica`;
      } else if (streak.length > 2) {
        title = `PIB recua ${percent(qoq)} ${when}, a ${ordinal(streak.length)} queda seguida`;
      } else if (before?.direction === 'up' && before.length >= 3) {
        title = `PIB recua ${percent(qoq)} ${when} e interrompe ${count(before.length)} altas seguidas`;
      } else {
        title = `PIB recua ${percent(qoq)} ${when}`;
      }
      break;
    case 'up':
      if (before?.direction === 'down' && before.length >= 2) {
        title = `PIB cresce ${percent(qoq)} ${when} e deixa a recessão técnica`;
      } else if (isRecord) {
        title = `PIB cresce ${percent(qoq)} ${when} e renova o recorde da série`;
      } else if (streak.length >= 3) {
        title = `PIB cresce ${percent(qoq)} ${when}, a ${ordinal(streak.length)} alta seguida`;
      } else {
        title = `PIB cresce ${percent(qoq)} ${when}`;
      }
      break;
    default:
      title = `PIB fica estável ${when}`;
  }

  const sentences = [
    `Sobre o ${formatQuarter(yearAgo(period), 'long')}, a economia ${
      directionOf(yoy) === 'flat'
        ? 'ficou estável'
        : `${yoy > 0 ? 'cresceu' : 'encolheu'} ${percent(yoy)}`
    }; em quatro trimestres, ${
      directionOf(ttm) === 'flat'
        ? 'o resultado acumulado é de estabilidade'
        : `${ttm > 0 ? 'a alta' : 'a queda'} acumulada é de ${percent(ttm)}`
    }.`,
  ];

  const current = gdp.level[index];
  const peakPeriod = peak && snapshot.periods[peak.index];
  if (isRecord) {
    sentences.push('O nível de atividade é o mais alto da série histórica.');
  } else if (peak && peakPeriod && current != null) {
    const gap = (current / peak.value - 1) * 100;
    sentences.push(
      Math.abs(gap) < 0.05
        ? 'O nível de atividade está no recorde da série.'
        : `O nível de atividade está ${percent(gap)} abaixo do pico, registrado no ${formatQuarter(
            peakPeriod,
            'long',
          )}.`,
    );
  }

  return { title, lede: sentences.join(' ') };
}

export interface Insight {
  readonly id: 'drivers' | 'margin' | 'breadth' | 'carryOver' | 'history';
  readonly label: string;
  readonly text: string;
}

const describePart = (part: ContributionPart) =>
  `${part.id === 'residual' ? 'de outros fatores' : ofName(part.id)} (${formatPoints(part.value)})`;

function driversInsight(
  snapshot: Snapshot,
  perspective: Perspective,
  index: number,
): Insight | null {
  const row = contributionAt(snapshot, perspective, index);
  if (!row) return null;

  const rising = row.total >= 0;
  const components = row.parts.filter((part) => part.id !== 'residual');
  const byImpact = [...components].sort((a, b) => (rising ? b.value - a.value : a.value - b.value));
  const drivers = byImpact.filter((part) => (rising ? part.value > 0.05 : part.value < -0.05));
  const offset = byImpact.at(-1);

  if (directionOf(row.total) === 'flat') {
    const largest = [...components].sort((a, b) => b.value - a.value);
    const [top, bottom] = [largest[0], largest.at(-1)];
    const detail =
      top && bottom && top.value > 0.05 && bottom.value < -0.05
        ? ` As maiores contribuições vieram ${describePart(top)} e ${describePart(bottom)}.`
        : '';
    return {
      id: 'drivers',
      label: 'Quem puxou',
      text: `O PIB ficou estável na comparação interanual.${detail}`,
    };
  }

  let text = `A ${rising ? 'alta' : 'queda'} interanual de ${percent(row.total)} veio ${
    drivers.length
      ? `sobretudo ${joinList(drivers.slice(0, 2).map(describePart))}`
      : 'de vários componentes, sem destaque individual'
  }.`;
  if (offset && offset.id !== 'residual' && (rising ? offset.value < -0.05 : offset.value > 0.05)) {
    const plural = isPlural(offset.id);
    const verb = rising ? (plural ? 'tiraram' : 'tirou') : plural ? 'somaram' : 'somou';
    text += ` Em sentido oposto, ${articleName(offset.id)} ${verb} ${formatPoints(Math.abs(offset.value), { signed: false })}`; // o ponto de "p.p." encerra a frase
  }
  return { id: 'drivers', label: 'Quem puxou', text };
}

function marginInsight(
  snapshot: Snapshot,
  perspective: Perspective,
  index: number,
): Insight | null {
  const moves = COMPONENTS[perspective]
    .map((id) => ({ id, value: snapshot.series[id].qoqSa[index] }))
    .filter((move): move is { id: SeriesId; value: number } => move.value != null)
    .sort((a, b) => b.value - a.value);
  if (!moves.length) return null;

  const parts = moves.map(
    (move) => `${nameOf(move.id)} ${formatPercent(move.value, { signed: true })}`,
  );
  return {
    id: 'margin',
    label: 'Na margem',
    text: `Contra o trimestre anterior, com ajuste sazonal: ${joinList(parts)}.`,
  };
}

function breadthInsight(
  snapshot: Snapshot,
  perspective: Perspective,
  index: number,
): Insight | null {
  const ids = perspective === 'supply' ? ACTIVITIES : COMPONENTS.demand;
  const { growing, total } = diffusionAt(snapshot, ids, 'yoy', index);
  if (total === 0) return null;

  const ranked = ids
    .map((id) => ({ id, value: snapshot.series[id].yoy[index] }))
    .filter((item): item is { id: SeriesId; value: number } => item.value != null)
    .sort((a, b) => b.value - a.value);
  const best = ranked[0];
  const worst = ranked.at(-1);
  const noun = perspective === 'supply' ? 'atividades' : 'componentes da demanda';

  let text = `${growing} de ${total} ${noun} cresceram sobre o mesmo trimestre do ano anterior.`;
  if (best && worst && best !== worst) {
    text += ` O melhor desempenho foi ${ofName(best.id)} (${formatPercent(best.value, {
      signed: true,
    })}); o pior, ${ofName(worst.id)} (${formatPercent(worst.value, { signed: true })}).`;
  }
  return { id: 'breadth', label: 'Difusão', text };
}

function carryOverInsight(snapshot: Snapshot, index: number): Insight | null {
  const carry = carryOverAt(snapshot, index);
  const period = snapshot.periods[index];
  if (!carry || period === undefined) return null;

  const { quarter } = parseQuarter(period);
  const condition =
    quarter === 4
      ? 'ficar no nível atual ao longo do próximo ano'
      : quarter === 3
        ? 'ficar estável no 4º trimestre'
        : 'ficar estável nos próximos trimestres';
  const direction = directionOf(carry.value);
  const outcome =
    direction === 'flat'
      ? 'terá crescimento próximo de zero'
      : `terá ${direction === 'up' ? 'alta' : 'queda'} de ${percent(carry.value)}`;
  return {
    id: 'carryOver',
    label: 'Carregamento',
    text: `Se o PIB ${condition}, ${carry.year} ${outcome} na média anual.`,
  };
}

function historyInsight(snapshot: Snapshot, index: number): Insight | null {
  const gdp = snapshot.series.gdp;
  const yoy = gdp.yoy[index];
  const mean = meanUntil(gdp.yoy, index);
  const first = snapshot.periods[0];
  if (yoy == null || mean == null || first === undefined) return null;

  const since = parseQuarter(first).year;
  const comparison =
    Math.abs(yoy - mean) < 0.05 ? 'em linha com a' : yoy > mean ? 'acima da' : 'abaixo da';
  const recessions = technicalRecessions(gdp.qoqSa.slice(0, index + 1)).length;

  return {
    id: 'history',
    label: 'Contexto',
    text: `O ritmo interanual de ${formatPercent(yoy)} está ${comparison} média de ${formatPercent(
      mean,
    )} desde ${since}. No período, a série teve ${recessions} ${
      recessions === 1 ? 'episódio' : 'episódios'
    } de recessão técnica.`,
  };
}

export function buildInsights(
  snapshot: Snapshot,
  perspective: Perspective,
  index: number,
): Insight[] {
  return [
    driversInsight(snapshot, perspective, index),
    marginInsight(snapshot, perspective, index),
    breadthInsight(snapshot, perspective, index),
    carryOverInsight(snapshot, index),
    historyInsight(snapshot, index),
  ].filter((insight): insight is Insight => insight !== null);
}
