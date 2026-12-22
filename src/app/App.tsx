import { useCallback, useMemo } from 'react';
import { snapshot } from '../data/index.ts';
import { technicalRecessions } from '../domain/indicators.ts';
import { useTheme } from '../lib/useTheme.ts';
import { ContributionSection } from '../sections/ContributionSection.tsx';
import { CycleSection } from '../sections/CycleSection.tsx';
import { GrowthSection } from '../sections/GrowthSection.tsx';
import { Header } from '../sections/Header.tsx';
import { HeatmapSection } from '../sections/HeatmapSection.tsx';
import { Hero } from '../sections/Hero.tsx';
import { Methodology } from '../sections/Methodology.tsx';
import { StatStrip } from '../sections/StatStrip.tsx';
import { StructureSection } from '../sections/StructureSection.tsx';
import styles from './App.module.css';
import { exportView } from './exportView.ts';
import { RANGES, useViewState } from './viewState.ts';

const LATEST = snapshot.periods.length - 1;

export function App() {
  const [theme, toggleTheme] = useTheme();
  const [view, update] = useViewState(snapshot.periods);

  // Toda a página se refere ao trimestre em foco.
  const focus = view.focus ? snapshot.periods.indexOf(view.focus) : LATEST;
  const quarters = RANGES.find((range) => range.id === view.range)?.quarters ?? 20;
  const from = Math.max(0, focus - quarters + 1);

  const recessions = useMemo(() => technicalRecessions(snapshot.series.gdp.qoqSa), []);

  const setFocus = useCallback(
    (index: number) => {
      update({ focus: index === LATEST ? null : (snapshot.periods[index] ?? null) });
    },
    [update],
  );

  const setFocusPeriod = useCallback(
    (period: string) => {
      setFocus(snapshot.periods.indexOf(period));
    },
    [setFocus],
  );

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header
        view={view}
        onChange={update}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExport={() => {
          exportView(snapshot, view, from, focus);
        }}
      />
      <main id="conteudo" className={styles.main}>
        <Hero
          snapshot={snapshot}
          focus={focus}
          latest={LATEST}
          recessions={recessions}
          onFocus={setFocus}
        />
        <StatStrip snapshot={snapshot} focus={focus} />
        <GrowthSection
          snapshot={snapshot}
          view={view}
          onChange={update}
          from={from}
          to={focus}
          onFocus={setFocus}
        />
        <ContributionSection
          snapshot={snapshot}
          perspective={view.perspective}
          from={from}
          to={focus}
          onFocus={setFocusPeriod}
        />
        <HeatmapSection
          snapshot={snapshot}
          perspective={view.perspective}
          measure={view.measure}
          focus={focus}
        />
        <CycleSection
          snapshot={snapshot}
          series={view.cycle}
          focus={focus}
          onChange={(cycle) => {
            update({ cycle });
          }}
        />
        <StructureSection
          snapshot={snapshot}
          perspective={view.perspective}
          focus={focus}
          onFocus={setFocus}
        />
        <Methodology meta={snapshot.meta} />
      </main>
    </>
  );
}
