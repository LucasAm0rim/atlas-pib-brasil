import { useMemo } from 'react';
import { LevelProfile } from '../components/charts/LevelProfile.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import button from '../components/ui/Button.module.css';
import type { Snapshot } from '../data/schema.ts';
import type { Episode } from '../domain/indicators.ts';
import { buildHeadline } from '../domain/narrative.ts';
import { formatQuarter } from '../domain/quarter.ts';
import styles from './Hero.module.css';

interface HeroProps {
  readonly snapshot: Snapshot;
  readonly focus: number;
  readonly latest: number;
  readonly recessions: readonly Episode[];
  readonly onFocus: (index: number) => void;
}

export function Hero({ snapshot, focus, latest, recessions, onFocus }: HeroProps) {
  const { title, lede } = useMemo(() => buildHeadline(snapshot, focus), [snapshot, focus]);
  const period = snapshot.periods[focus] ?? '';
  const isLatest = focus === latest;

  return (
    <section className={styles.hero} aria-labelledby="manchete">
      <div className={styles.copy}>
        <h1 id="manchete" key={period} className={styles.title}>
          {title}
        </h1>
        <div className={styles.aside}>
          <p className={styles.status} aria-live="polite">
            {isLatest ? (
              <>
                Última divulgação do IBGE: <strong>{formatQuarter(period, 'long')}</strong>
              </>
            ) : (
              <>
                Analisando o <strong>{formatQuarter(period, 'long')}</strong>
              </>
            )}
          </p>
          <p className={styles.lede}>{lede}</p>
          {!isLatest && (
            <button
              type="button"
              className={button.button}
              onClick={() => {
                onFocus(latest);
              }}
            >
              <Icon name="back" />
              Voltar ao {formatQuarter(snapshot.periods[latest] ?? '', 'short')}
            </button>
          )}
        </div>
      </div>

      <LevelProfile
        periods={snapshot.periods}
        level={snapshot.series.gdp.level}
        qoqSa={snapshot.series.gdp.qoqSa}
        recessions={recessions}
        focus={focus}
        onFocus={onFocus}
      />

      <p className={styles.caption}>
        Nível do PIB: índice de volume com ajuste sazonal, média de 1995 = 100.{' '}
        <span className={styles.key} aria-hidden="true" />
        Recessão técnica, dois ou mais trimestres seguidos de queda. Selecione qualquer trimestre no
        gráfico para analisá-lo.
      </p>
    </section>
  );
}
