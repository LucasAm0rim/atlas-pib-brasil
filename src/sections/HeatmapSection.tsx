import { ActivityHeatmap } from '../components/ActivityHeatmap.tsx';
import { DETAIL_ROWS, type Measure, type Perspective } from '../data/catalog.ts';
import type { Snapshot } from '../data/schema.ts';
import { MEASURE_INFO } from '../domain/measures.ts';
import { formatQuarter } from '../domain/quarter.ts';
import styles from './HeatmapSection.module.css';
import section from './Section.module.css';

interface HeatmapSectionProps {
  readonly snapshot: Snapshot;
  readonly perspective: Perspective;
  readonly measure: Measure;
  readonly focus: number;
}

const COLUMNS = 12;

export function HeatmapSection({ snapshot, perspective, measure, focus }: HeatmapSectionProps) {
  const from = Math.max(0, focus - COLUMNS + 1);
  const title = perspective === 'supply' ? 'Por atividade econômica' : 'Por componente da demanda';
  const description = `${MEASURE_INFO[measure].description}, em %, nos ${COLUMNS} trimestres até o ${formatQuarter(
    snapshot.periods[focus] ?? '',
    'long',
  )}.`;

  return (
    <section className={section.section} aria-labelledby="atividades">
      <header className={section.head}>
        <div>
          <h2 id="atividades" className={section.title}>
            {title}
          </h2>
          <p className={section.description}>{description}</p>
        </div>
        <div className={styles.scale} aria-hidden="true">
          <span>Queda</span>
          <span className={styles.ramp} />
          <span>Alta</span>
        </div>
      </header>

      <ActivityHeatmap
        snapshot={snapshot}
        rows={DETAIL_ROWS[perspective]}
        measure={measure}
        from={from}
        to={focus}
        caption={`${title}. ${description}`}
      />
    </section>
  );
}
