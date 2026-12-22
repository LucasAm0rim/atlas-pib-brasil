import { useMemo } from 'react';
import { PeakGapTable } from '../components/PeakGapTable.tsx';
import { RateChart } from '../components/charts/RateChart.tsx';
import { ACTIVITIES, COMPONENTS, type Perspective } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { investmentReading, peakGapReading } from '../domain/cycleNarrative.ts';
import { investmentRateAt, peakGaps } from '../domain/cycles.ts';
import styles from './CycleSection.module.css';
import section from './Section.module.css';

interface StructureSectionProps {
  readonly snapshot: Snapshot;
  readonly perspective: Perspective;
  readonly focus: number;
  readonly onFocus: (index: number) => void;
}

/** Duas leituras de longo prazo: quem ficou para trás e quanto o país investe. */
export function StructureSection({ snapshot, perspective, focus, onFocus }: StructureSectionProps) {
  const supply = perspective === 'supply';
  const gaps = useMemo(
    () => peakGaps(snapshot, supply ? ACTIVITIES : COMPONENTS.demand, focus),
    [snapshot, supply, focus],
  );
  const { periods, rates } = useMemo(() => {
    const periods = snapshot.periods.slice(0, focus + 1);
    return { periods, rates: periods.map((_, index) => investmentRateAt(snapshot, index)) };
  }, [snapshot, focus]);

  const gapReading = peakGapReading(snapshot, gaps, supply ? 'atividades' : 'componentes');
  const rateReading = investmentReading(snapshot, focus);

  return (
    <div className={styles.pair}>
      {gapReading && (
        <section className={section.section} aria-labelledby="picos">
          <header className={section.head}>
            <div>
              <h2 id="picos" className={section.title}>
                {gapReading.title}
              </h2>
              <p className={section.description}>{gapReading.text}</p>
            </div>
          </header>
          <PeakGapTable gaps={gaps} periods={snapshot.periods} caption="Distância até o pico" />
          <p className={section.note}>
            Nível atual comparado ao maior da própria série, com ajuste sazonal.
          </p>
        </section>
      )}
      {rateReading && (
        <section className={section.section} aria-labelledby="investimento">
          <header className={section.head}>
            <div>
              <h2 id="investimento" className={section.title}>
                {rateReading.title}
              </h2>
              <p className={section.description}>{rateReading.text}</p>
            </div>
          </header>
          <RateChart
            periods={periods}
            values={rates}
            label="Taxa de investimento, em % do PIB"
            onSelect={onFocus}
          />
          <p className={section.note}>
            Formação bruta de capital fixo sobre o PIB, a preços correntes, em quatro trimestres.
          </p>
        </section>
      )}
    </div>
  );
}
