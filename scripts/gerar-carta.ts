/**
 * Gera docs/carta_pib.pdf: a leitura de longo prazo em duas páginas.
 *
 *   npm run carta
 *
 * Usa as mesmas funções de domínio do painel, então os números são os mesmos. Os
 * gráficos são SVG desenhados aqui, e a impressão usa o Chrome ou o Chromium.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ACTIVITIES, SERIES } from '../src/data/catalog.ts';
import { parseSnapshot } from '../src/data/schema.ts';
import {
  annualizedGrowth,
  investmentRateAt,
  peakGaps,
  recoveries,
  type Recovery,
} from '../src/domain/cycles.ts';
import { carryOverAt, peakUntil } from '../src/domain/indicators.ts';
import { formatQuarter, parseQuarter } from '../src/domain/quarter.ts';
import { formatNumber, formatPercent } from '../src/lib/format.ts';

const ROOT = join(import.meta.dirname, '..');
const TARGET = join(ROOT, 'docs', 'carta_pib.pdf');
const C = {
  ink: '#1c1b19',
  navy: '#1f2f4d',
  gold: '#a9823a',
  wine: '#7a2331',
  rule: '#cfc6b4',
  muted: '#6b655a',
  soft: '#b9b2a4',
} as const;

const snapshot = parseSnapshot(
  JSON.parse(readFileSync(join(ROOT, 'src/data/snapshot.json'), 'utf8')) as unknown,
);
const { periods, series } = snapshot;
const last = periods.length - 1;
const at = (period: string) => periods.indexOf(period);
const quarter = (index: number, style: 'long' | 'compact' = 'long') =>
  formatQuarter(periods[index] ?? '', style);

/** Falha cedo, em vez de imprimir um número ausente. */
function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`sem valor para ${what}`);
  return value;
}

interface TextStyle {
  readonly anchor?: 'start' | 'middle' | 'end';
  readonly size?: number;
  readonly color?: string;
  readonly weight?: number;
}

const text = (
  x: number,
  y: number,
  content: string,
  { anchor = 'start', size = 10.5, color = C.ink, weight = 400 }: TextStyle = {},
) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" fill="${color}" font-weight="${weight}">${content}</text>`;
const segment = (x1: number, y1: number, x2: number, y2: number, color: string, width = 0.6) =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${width}"/>`;
const svg = (width: number, height: number, parts: readonly string[], label: string) =>
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${parts.join('')}</svg>`;
const polyline = (points: readonly string[], color: string, width: number) =>
  `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;

function recoveryChart(
  cycles: readonly Recovery[],
  [low, high, step]: readonly [number, number, number],
  label: string,
): string {
  const [left, right, top, bottom] = [34, 640, 10, 212];
  const x = (q: number) => left + (q / 40) * (right - left);
  const y = (v: number) => bottom - ((v - low) / (high - low)) * (bottom - top);
  const colors: Record<string, string> = { '2008': C.navy, '2014': C.wine, '2019': C.gold };
  const parts: string[] = [];
  for (let tick = low; tick <= high; tick += step) {
    parts.push(segment(left, y(tick), right, y(tick), tick === 100 ? C.ink : C.rule));
    parts.push(
      text(left - 6, y(tick) + 3.5, String(tick), { anchor: 'end', size: 9.5, color: C.muted }),
    );
  }
  for (let tick = 0; tick <= 40; tick += 4) {
    parts.push(
      text(x(tick), bottom + 15, String(tick), { anchor: 'middle', size: 9.5, color: C.muted }),
    );
  }
  parts.push(
    text(x(20), bottom + 30, 'Trimestres desde o pico', {
      anchor: 'middle',
      size: 9.5,
      color: C.muted,
    }),
  );
  for (const cycle of cycles) {
    const color = colors[cycle.id];
    if (color === undefined) continue;
    const path = cycle.path.slice(0, 41);
    parts.push(
      polyline(
        path.map((v, q) => `${x(q).toFixed(1)},${y(v).toFixed(1)}`),
        color,
        cycle.id === '2014' ? 2.6 : 1.8,
      ),
    );
    const end = path.length - 1;
    parts.push(
      text(x(end) + 7, y(path[end] ?? 100) + 3.5, String(parseQuarter(cycle.peak).year), {
        size: 11,
        color,
        weight: 600,
      }),
    );
    if (cycle.id === '2014' && cycle.quarters !== null) {
      parts.push(
        `<circle cx="${x(cycle.quarters).toFixed(1)}" cy="${y(path[cycle.quarters] ?? 100).toFixed(1)}" r="4" fill="${color}"/>`,
        text(x(cycle.quarters) - 6, y(100) - 9, `${cycle.quarters} trimestres`, {
          anchor: 'end',
          size: 11,
          color,
          weight: 600,
        }),
      );
    }
  }
  return svg(690, 246, parts, `${label} depois de cada pico, com o pico igual a 100`);
}

function investmentChart(peakIndex: number): string {
  const [left, right, top, bottom, low, high] = [30, 300, 20, 172, 14, 22];
  const x = (i: number) => left + (i / last) * (right - left);
  const y = (v: number) => bottom - ((v - low) / (high - low)) * (bottom - top);
  const parts: string[] = [];
  for (let tick = low; tick <= high; tick += 2) {
    parts.push(segment(left, y(tick), right, y(tick), C.rule));
    parts.push(
      text(left - 5, y(tick) + 3.5, `${tick}%`, { anchor: 'end', size: 9.5, color: C.muted }),
    );
  }
  periods.forEach((period, i) => {
    const { year, quarter: q } = parseQuarter(period);
    if (q === 1 && year % 5 === 0) {
      parts.push(
        text(x(i), bottom + 15, String(year), { anchor: 'middle', size: 9.5, color: C.muted }),
      );
    }
  });
  const points = periods.flatMap((_, i) => {
    const rate = investmentRateAt(snapshot, i);
    return rate === null ? [] : [`${x(i).toFixed(1)},${y(rate).toFixed(1)}`];
  });
  parts.push(polyline(points, C.navy, 2));
  for (const [i, dx, dy, anchor] of [
    [peakIndex, 0, -9, 'middle'],
    [last, 7, 4, 'start'],
  ] as const) {
    const rate = must(investmentRateAt(snapshot, i), 'taxa de investimento');
    parts.push(
      `<circle cx="${x(i).toFixed(1)}" cy="${y(rate).toFixed(1)}" r="3" fill="${C.wine}"/>`,
      text(x(i) + dx, y(rate) + dy, formatPercent(rate), {
        anchor,
        size: 11,
        color: C.wine,
        weight: 600,
      }),
    );
  }
  return svg(340, 192, parts, 'Taxa de investimento, em % do PIB');
}

function gapBars(): string {
  const gaps = peakGaps(snapshot, ACTIVITIES, last);
  const widest = Math.max(1, -(gaps[0]?.gap ?? 0));
  return svg(
    340,
    gaps.length * 15 + 4,
    gaps.flatMap(({ id, gap, peakIndex }, i) => {
      const y = 11 + i * 15;
      const width = (-gap / widest) * 118;
      const atPeak = gap > -0.05;
      return [
        text(0, y, SERIES[id].short),
        `<rect x="${(230 - width).toFixed(1)}" y="${y - 8}" width="${Math.max(1.5, width).toFixed(1)}" height="9" fill="${gap < -5 ? C.wine : C.soft}"/>`,
        text(280, y, atPeak ? 'no pico' : formatPercent(gap), { anchor: 'end', weight: 600 }),
        text(330, y, quarter(peakIndex, 'compact'), { anchor: 'end', size: 9.5, color: C.muted }),
      ];
    }),
    'Distância de cada atividade até o próprio pico',
  );
}

const font = (file: string, family: string, style = 'normal') =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:200 900;src:url(data:font/woff2;base64,${readFileSync(
    join(ROOT, 'docs/fontes', file),
  ).toString('base64')}) format('woff2')}`;

const css = `${font('playfair-display-latin-wght-normal.woff2', 'Playfair')}
${font('source-serif-4-latin-wght-normal.woff2', 'Fonte Texto')}
${font('source-serif-4-latin-wght-italic.woff2', 'Fonte Texto', 'italic')}
@page{size:A4;margin:0}*{box-sizing:border-box}
body{margin:0;font:400 10.6pt/1.45 'Fonte Texto';color:${C.ink};-webkit-print-color-adjust:exact}
.p{width:210mm;height:297mm;padding:15mm 18mm 12mm;background:#fbf8f1;position:relative}
.p+.p{page-break-before:always}
.k{display:flex;justify-content:space-between;font-size:9.5pt;color:${C.muted};border-bottom:.6pt solid ${C.ink};padding-bottom:2.4mm}
h1{font:500 30pt/1.12 Playfair;margin:7mm 0 3mm;color:${C.navy}}
.d{font-style:italic;font-size:12.6pt;line-height:1.42;margin:0 0 6mm;max-width:166mm}
.b{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;border-top:.6pt solid ${C.rule};border-bottom:.6pt solid ${C.rule};padding:3mm 0;margin-bottom:5mm}
.b b{display:block;font:500 19pt/1.2 Playfair;color:${C.navy};font-feature-settings:"lnum"}
.b span{display:block;font-size:9.4pt;line-height:1.35;color:${C.muted}}
h2{font:600 13.6pt/1.25 Playfair;color:${C.navy};margin:4.6mm 0 1.4mm}p{margin:0 0 2.4mm}
svg{width:100%;display:block;font-family:'Fonte Texto';font-feature-settings:"lnum","tnum"}
.g{display:grid;grid-template-columns:1fr 1fr;gap:9mm}
table{width:100%;border-collapse:collapse;font-size:9.8pt;font-feature-settings:"lnum","tnum"}
th{font-weight:600;text-align:right;border-bottom:.8pt solid ${C.ink};padding:1mm 0}td{text-align:right;border-bottom:.4pt solid ${C.rule};padding:1.1mm 0}
th:first-child,td:first-child{text-align:left}
.f{position:absolute;left:18mm;right:18mm;bottom:10mm;font-size:8.6pt;line-height:1.4;color:${C.muted};border-top:.6pt solid ${C.rule};padding-top:2mm}`;

function build(): string {
  const cycles = recoveries(series.gdp.level, periods, last);
  const byId = (id: string) =>
    must(
      cycles.find((cycle) => cycle.id === id),
      `ciclo de ${id}`,
    );
  const [c2008, c2014, c2019] = [byId('2008'), byId('2014'), byId('2019')];
  const took = must(c2014.quarters, 'volta ao pico de 2014');
  const rate = must(investmentRateAt(snapshot, last), 'taxa de investimento');
  let peakRate = { index: last, rate };
  periods.forEach((_, index) => {
    const value = investmentRateAt(snapshot, index);
    if (value !== null && value > peakRate.rate) peakRate = { index, rate: value };
  });
  const gaps = peakGaps(snapshot, ACTIVITIES, last);
  const gapOf = (id: 'manufacturing' | 'construction') =>
    must(
      gaps.find((item) => item.id === id),
      id,
    ).gap;
  // De pico a pico, para não comparar um vale com um pico.
  const top = must(peakUntil(series.gdp.level, last), 'pico do PIB').index;
  const [start, middle] = [at('1997Q4'), at('2014Q1')];
  const spans = (['gdp', 'households', 'investment', 'manufacturing', 'agro'] as const).map(
    (id) => ({
      name: SERIES[id].short,
      before: must(annualizedGrowth(series[id].level, start, middle), id),
      after: must(annualizedGrowth(series[id].level, middle, top), id),
    }),
  );
  const gdp = must(spans[0], 'crescimento do PIB');
  const invest = must(spans[2], 'crescimento do investimento');
  const carry = must(carryOverAt(snapshot, last), 'carregamento');
  const investCycles = recoveries(series.investment.level, periods, last);
  const investOpen = must(
    investCycles.find((cycle) => cycle.id === '2014'),
    'investimento desde 2014',
  );
  // O título e o texto afirmam isto. Se os dados mudarem, a carta precisa ser reescrita.
  if (investOpen.quarters !== null || gapOf('manufacturing') > -5 || gapOf('construction') > -5) {
    throw new Error('a tese da carta não vale mais para estes dados: revise o texto');
  }
  const leaders = ACTIVITIES.map((id) => ({
    id,
    growth: must(annualizedGrowth(series[id].level, middle, last), id),
  }))
    .sort((a, b) => b.growth - a.growth)
    .slice(0, 3)
    .map(
      ({ id, growth }) =>
        `${SERIES[id].label.toLocaleLowerCase('pt-BR')} (${formatPercent(growth)})`,
    );
  const near = gaps.filter((item) => item.gap > -2).length;
  const abs = (value: number) => formatPercent(Math.abs(value));
  const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(snapshot.meta.fetchedAt));

  const kpis = [
    [`${took} trimestres`, 'para o PIB voltar ao pico de 2014'],
    [formatPercent(gdp.after), `ao ano desde 2014; antes, ${formatPercent(gdp.before)}`],
    [formatPercent(rate), `do PIB em investimento; no pico, ${formatPercent(peakRate.rate)}`],
    [formatPercent(gapOf('manufacturing')), 'indústria de transformação contra 2008'],
  ];
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>O PIB voltou, o investimento não</title><style>${css}</style>
<section class="p"><div class="k"><span>Carta do PIB, até o ${quarter(last)}</span><span>Lucas Amorim</span></div>
<h1>O PIB voltou, o investimento não</h1>
<p class="d">A economia brasileira levou ${took} trimestres para recuperar o nível de 2014 e passou a crescer mais devagar. As partes que não voltaram são as que constroem capacidade: investimento, construção e indústria de transformação.</p>
<div class="b">${kpis.map(([value, label]) => `<div><b>${value}</b><span>${label}</span></div>`).join('')}</div>
<h2>A recuperação mais longa da série</h2>
<p>Depois do pico de 2008, o PIB voltou ao nível anterior em ${c2008.quarters} trimestres. Depois do pico de 2019, também foram ${c2019.quarters}, apesar de a queda ter sido de ${abs(c2019.depth)}. O ciclo de 2014 foi diferente: a perda se espalhou por quase três anos, e a pandemia chegou antes de a volta terminar.</p>
${recoveryChart(cycles, [85, 120, 5], 'PIB')}
<h2>Um ritmo mais lento desde então</h2>
<table><thead><tr><th>Crescimento médio ao ano</th><th>${quarter(start, 'compact')} a ${quarter(middle, 'compact')}</th><th>${quarter(middle, 'compact')} a ${quarter(top, 'compact')}</th></tr></thead><tbody>${spans
    .map(
      (row) =>
        `<tr><td>${row.name}</td><td>${formatPercent(row.before)}</td><td>${formatPercent(row.after)}</td></tr>`,
    )
    .join('')}</tbody></table>
<p style="margin-top:3.4mm"><b>Onde estamos.</b> No ${quarter(last)}, o PIB variou ${formatPercent(must(series.gdp.qoqSa[last], 'margem'), { signed: true })} sobre o trimestre anterior e ${formatPercent(must(series.gdp.yoy[last], 'interanual'), { signed: true })} sobre um ano antes. Se ficar parado nesse nível, ${carry.year} fecha com variação de ${formatPercent(carry.value, { signed: true })}.</p>
<div class="f">Gráfico: índice de volume com ajuste sazonal, pico de cada ciclo = 100. Picos e vales do Codace/FGV. A tabela compara dois períodos que começam e terminam em picos do PIB, para não misturar recessão com tendência.</div></section>
<section class="p"><div class="k"><span>O PIB voltou, o investimento não</span><span>2</span></div>
<div class="g"><div><h2>Quanto o país investe</h2>${investmentChart(peakRate.index)}</div>
<div><h2>Por que isso importa</h2>
<p>O investimento de hoje é a capacidade de produzir de amanhã. A taxa saiu de ${formatPercent(peakRate.rate)} do PIB, nos quatro trimestres até o ${quarter(peakRate.index)}, para ${formatPercent(rate)}.</p>
<p>Em volume, o investimento crescia ${formatPercent(invest.before)} ao ano até 2014. De lá para cá, ${invest.after < 0 ? `encolheu ${abs(invest.after)}` : `cresceu ${abs(invest.after)}`} ao ano. É difícil sustentar um crescimento maior com menos máquinas e obras.</p></div></div>
<h2>O investimento, ciclo a ciclo</h2>
<p>Depois de 2008, o investimento voltou ao pico em ${must(
    must(
      investCycles.find((x) => x.id === '2008'),
      '2008',
    ).quarters,
    'volta do investimento',
  )} trimestres. Depois de 2014, ${investOpen.path.length - 1} trimestres não bastaram.</p>
${recoveryChart(investCycles, [60, 130, 10], 'Investimento')}
<div class="g"><div><h2>Quem já passou do pico</h2>${gapBars()}</div>
<div><h2>Uma recuperação desigual</h2>
<p>${near} das ${gaps.length} atividades estão no maior nível da série ou a menos de 2% dele. As que mais cresceram ao ano desde 2014 foram ${leaders[0] ?? ''}, ${leaders[1] ?? ''} e ${leaders[2] ?? ''}.</p>
<p>A indústria de transformação está ${abs(gapOf('manufacturing'))} abaixo de 2008, e a construção, ${abs(gapOf('construction'))} abaixo de 2014.</p></div></div>
<h2>O que ainda não sei</h2>
<p>Estes dados mostram onde o crescimento parou, e não por quê. Separar o peso do juro, da política fiscal e da produtividade exige outro método. A taxa de investimento também muda com o preço relativo das máquinas.</p>
<div class="f">Fonte: IBGE, Contas Nacionais Trimestrais (SIDRA 5932, 1621 e 1846), consultado em ${date}. Os valores são revisados a cada divulgação. A distância até o pico usa índices com ajuste sazonal; ao lado, o trimestre do pico. Painel, código e testes: github.com/LucasAm0rim/atlas-pib-brasil.</div></section></html>`;
}

function findChrome(): string {
  for (const name of ['google-chrome', 'chromium', 'chrome']) {
    try {
      return execFileSync('which', [name], { encoding: 'utf8' }).trim();
    } catch {
      continue;
    }
  }
  throw new Error('a carta precisa do Chrome ou do Chromium instalado');
}

const folder = mkdtempSync(join(tmpdir(), 'carta-'));
try {
  const source = join(folder, 'carta.html');
  writeFileSync(source, build());
  execFileSync(
    findChrome(),
    [
      '--headless',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${TARGET}`,
      pathToFileURL(source).href,
    ],
    { stdio: 'ignore', timeout: 90_000 },
  );
  console.log(
    `docs/carta_pib.pdf gerada, até o ${quarter(last)} (${formatNumber(last + 1, { digits: 0 })} trimestres).`,
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
