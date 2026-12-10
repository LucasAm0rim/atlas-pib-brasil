import { useMemo, type CSSProperties } from 'react';
import { seriesColor } from '../components/charts/colors.ts';
import { ContributionChart } from '../components/charts/ContributionChart.tsx';
import { COMPONENTS, SERIES, type Perspective } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { contributionRange } from '../domain/contributions.ts';
import section from './Section.module.css';

interface ContributionSectionProps {
  readonly snapshot: Snapshot;
  readonly perspective: Perspective;
  readonly from: number;
  readonly to: number;
  readonly onFocus: (period: string) => void;
}

export function ContributionSection({
  snapshot,
  perspective,
  from,
  to,
  onFocus,
}: ContributionSectionProps) {
  const rows = useMemo(
    () => contributionRange(snapshot, perspective, from, to),
    [snapshot, perspective, from, to],
  );
  const residualLabel = perspective === 'supply' ? 'Resíduo' : 'Estoques e resíduo';

  return (
    <section className={section.section} aria-labelledby="contribuicao">
      <header className={section.head}>
        <div>
          <h2 id="contribuicao" className={section.title}>
            Contribuição para o crescimento interanual
          </h2>
          <p className={section.description}>
            Quanto cada componente somou ou tirou da variação do PIB sobre o mesmo trimestre do ano
            anterior, em pontos percentuais. As barras somam o traço horizontal, que marca o PIB.
          </p>
        </div>
      </header>

      <ul className={section.legend} aria-label="Legenda">
        {COMPONENTS[perspective].map((id) => (
          <li key={id}>
            <span
              className={section.keySquare}
              style={{ '--key': seriesColor(id) } as CSSProperties}
            />
            {SERIES[id].label}
          </li>
        ))}
        <li>
          <span
            className={section.keySquare}
            style={{ '--key': seriesColor('residual') } as CSSProperties}
          />
          {residualLabel}
        </li>
        <li>
          <span className={section.key} style={{ '--key': 'var(--ink)' } as CSSProperties} />
          PIB
        </li>
      </ul>

      <ContributionChart rows={rows} residualLabel={residualLabel} onSelect={onFocus} />

      <p className={section.note}>
        {perspective === 'supply'
          ? 'O resíduo vem do encadeamento dos índices de volume e costuma ficar abaixo de 0,1 p.p.'
          : 'O IBGE publica a variação de estoques só a preços correntes; ela entra aqui junto com o resíduo do encadeamento.'}
      </p>
    </section>
  );
}
