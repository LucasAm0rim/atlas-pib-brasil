# Atlas PIB Brasil

Brazil's quarterly GDP, read the way an economist reads an IBGE release: what happened this quarter, which sectors drove it, and how it compares with the last thirty years. All the numbers and all the copy come from official IBGE data. Nothing is typed in by hand.

![Headline and GDP level profile since 1996](docs/hero.png)

## What it does

- **Writes the headline from the data.** "PIB recua 0,4% no 3º trimestre de 2026 e interrompe 20 altas seguidas" is generated: rules detect streaks, technical recessions, record highs and recoveries. When IBGE publishes a new quarter, the copy updates with it.
- **Lets you analyze any quarter since 1996.** Select a point on the GDP profile (or any chart) and the whole page is rewritten as of that quarter: headline, indicators, contributions and the activity map. The pandemic shock (`?trimestre=2020T2`) and the 2015 recession (`?trimestre=2015T4`) are good places to start.
- **Decomposes growth correctly.** Each component's contribution to year-on-year growth is its nominal share in the base period times its volume growth. On the supply side the parts add up to GDP within 0.1 p.p. on average. The residual is shown, not hidden.
- **Covers both sides of the accounts.** Supply (agriculture, industry, services, net taxes, plus 12 activities) and demand (households, government, investment, exports, imports).
- **Makes every view shareable.** Perspective, growth measure, period, hidden series and quarter live in the URL.
- **Exports what you see** as a CSV that opens correctly in Excel and LibreOffice set to pt-BR.

![Growth by component and reading of the quarter](docs/analysis.png)

## Data

| SIDRA table                                   | Content                                               |
| --------------------------------------------- | ----------------------------------------------------- |
| [5932](https://sidra.ibge.gov.br/tabela/5932) | Growth rates: q/q seasonally adjusted, y/y, 4Q, YTD   |
| [1621](https://sidra.ibge.gov.br/tabela/1621) | Seasonally adjusted volume index (1995 = 100)         |
| [1846](https://sidra.ibge.gov.br/tabela/1846) | Current prices (R$ million), for contribution weights |

`npm run data:fetch` downloads the three tables and writes `src/data/snapshot.json`. The script validates the snapshot before writing it: the time axis must have no gaps, every series must have the right length, and the GDP series must be complete. The file is committed, so builds are reproducible and the page never depends on SIDRA being online.

A [scheduled workflow](.github/workflows/refresh-data.yml) runs the fetch every Monday. If the numbers changed (a new quarter or a revision), it runs the full test suite, commits the snapshot and redeploys.

## Method notes

- **Contributions:** `cᵢ(t) = sᵢ · wᵢ(t−4) · gᵢ(t)`, where `w` is the component's share of nominal GDP in the same quarter one year earlier, `g` its y/y volume growth and `s` its sign (−1 for imports). On the demand side the residual also contains the change in inventories, which IBGE publishes only at current prices.
- **Technical recession:** two or more consecutive quarters of seasonally adjusted contraction. This is a mechanical rule. Official business-cycle dating in Brazil is done by CODACE/FGV.
- **Vintage:** values are IBGE's latest revision, not the first estimate published for each quarter.

## Engineering

- **React 19 + TypeScript** in its strictest settings (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) and **ESLint** with `strictTypeChecked`.
- **Hand-built SVG charts** on `d3-scale` and `d3-shape` instead of a chart library. This gives full control over the marks and keeps the bundle lean.
- **Pure domain layer.** `src/domain` has no React and no DOM: quarters, contributions, indicators and narrative are plain functions tested against fixtures and against the real snapshot. Every quarter in the series must produce a well-formed headline.
- **Accessibility:**
  - Keyboard: charts are keyboard-navigable (←/→ by quarter, PgUp/PgDn by year, Enter to analyze), and the controls follow the WAI-ARIA radio pattern.
  - Data tables: the activity map is a real `<table>`, and the growth chart has a table view.
  - Text contrast: all text meets WCAG AA in both themes.
  - Motion: animations respect `prefers-reduced-motion`.
- **Color is validated, not eyeballed.** The categorical palette passes color-vision-deficiency checks for adjacent series (ΔE ≥ 11) against both theme surfaces. The diverging scale (contraction ↔ growth) uses a neutral midpoint, and each heatmap cell prints its value, so color is never the only channel.
- **Themes:** light and dark are tuned separately. The theme is resolved before first paint, so there is no flash.
- **CI:** type check, lint, formatting and tests on every PR. Deploys go to GitHub Pages.

```
src/
├── app/          App shell, URL view state, CSV export
├── components/   Charts (LevelProfile, GrowthChart, ContributionChart, Sparkline), heatmap, UI primitives
├── data/         Series catalog, snapshot schema/validation, snapshot.json
├── domain/       Quarters, measures, contributions, indicators, narrative (pure, tested)
├── lib/          Formatting (pt-BR), CSV, hooks
├── sections/     Page sections
└── styles/       Design tokens and global styles
scripts/
└── fetch-ibge.ts SIDRA → snapshot.json
```

## Running locally

Requires Node 22.18+ (the fetch script runs TypeScript natively).

```bash
npm install
npm run dev          # development server
npm run check        # typecheck + lint + format + tests
npm run build        # production build in dist/
npm run data:fetch   # refresh the IBGE snapshot
```

## Source

Data: IBGE, Contas Nacionais Trimestrais. This is an independent project with no affiliation to IBGE.
