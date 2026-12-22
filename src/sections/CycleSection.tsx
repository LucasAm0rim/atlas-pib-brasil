import { useMemo, type CSSProperties } from 'react';
import { cycleColor, isMainCycle } from '../components/charts/colors.ts';
import { RecoveryChart } from '../components/charts/RecoveryChart.tsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.tsx';
import { CYCLE_SERIES, SERIES, type CycleSeries } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { recoveryReading } from '../domain/cycleNarrative.ts';
import { recoveries } from '../domain/cycles.ts';
import { parseQuarter } from '../domain/quarter.ts';
import section from './Section.module.css';

interface CycleSectionProps {
  readonly snapshot: Snapshot;
  readonly series: CycleSeries;
  readonly focus: number;
  readonly onChange: (series: CycleSeries) => void;
}

const OPTIONS = CYCLE_SERIES.map((value) => ({ value, label: SERIES[value].short }));

export function CycleSection({ snapshot, series, focus, onChange }: CycleSectionProps) {
  const cycles = useMemo(
    () => recoveries(snapshot.series[series].level, snapshot.periods, focus),
    [snapshot, series, focus],
  );
  const reading = recoveryReading(series, cycles, snapshot.periods);
  if (!reading) return null;

  return (
    <section className={section.section} aria-labelledby="ciclos">
      <header className={section.head}>
        <div>
          <h2 id="ciclos" className={section.title}>
            {reading.title}
          </h2>
          <p className={section.description}>{reading.text}</p>
        </div>
        <SegmentedControl
          label="Série comparada nos ciclos"
          options={OPTIONS}
          value={series}
          onChange={onChange}
        />
      </header>

      <ul className={section.legend} aria-label="Legenda">
        {cycles
          .filter((cycle) => isMainCycle(cycle.id))
          .map((cycle) => (
            <li key={cycle.id}>
              <span
                className={section.key}
                style={{ '--key': cycleColor(cycle.id) } as CSSProperties}
              />
              Pico de {parseQuarter(cycle.peak).year}
            </li>
          ))}
        {cycles.some((cycle) => !isMainCycle(cycle.id)) && (
          <li>
            <span className={section.key} style={{ '--key': 'var(--ink-3)' } as CSSProperties} />
            Ciclos anteriores
          </li>
        )}
      </ul>

      <RecoveryChart cycles={cycles} label={SERIES[series].label} />

      <p className={section.note}>
        Índice com ajuste sazonal, pico do ciclo = 100. O ponto marca a volta ao nível do pico.
        Picos e vales datados pelo Codace/FGV.
      </p>
    </section>
  );
}
