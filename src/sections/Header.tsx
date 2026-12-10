import { MEASURES, type Measure, type Perspective } from '../data/catalog.ts';
import { RANGES, type RangeId, type ViewState } from '../app/viewState.ts';
import { MEASURE_INFO } from '../domain/measures.ts';
import { Icon } from '../components/ui/Icon.tsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.tsx';
import button from '../components/ui/Button.module.css';
import type { Theme } from '../lib/useTheme.ts';
import styles from './Header.module.css';

interface HeaderProps {
  readonly view: ViewState;
  readonly onChange: (patch: Partial<ViewState>) => void;
  readonly theme: Theme;
  readonly onToggleTheme: () => void;
  readonly onExport: () => void;
}

const PERSPECTIVES = [
  { value: 'supply', label: 'Oferta' },
  { value: 'demand', label: 'Demanda' },
] as const satisfies readonly { value: Perspective; label: string }[];

const MEASURE_OPTIONS = MEASURES.map((value) => ({ value, label: MEASURE_INFO[value].label }));
const RANGE_OPTIONS = RANGES.map(({ id, label }) => ({ value: id, label }));

export function Header({ view, onChange, theme, onToggleTheme, onExport }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a className={styles.brand} href="./" aria-label="Atlas PIB Brasil, início">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="var(--ink)" />
            <path
              d="M5 23c3.5 0 4.5-6 8-6s3.5 3 6.5 3S24 9 27 9"
              fill="none"
              stroke="var(--paper)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Atlas PIB Brasil</span>
        </a>

        <div className={styles.controls} role="group" aria-label="Opções de visualização">
          <SegmentedControl
            label="Ótica do PIB"
            options={PERSPECTIVES}
            value={view.perspective}
            onChange={(perspective: Perspective) => {
              onChange({ perspective, hidden: [] });
            }}
          />
          <SegmentedControl
            label="Taxa de crescimento"
            options={MEASURE_OPTIONS}
            value={view.measure}
            onChange={(measure: Measure) => {
              onChange({ measure });
            }}
          />
          <SegmentedControl
            label="Período dos gráficos"
            options={RANGE_OPTIONS}
            value={view.range}
            onChange={(range: RangeId) => {
              onChange({ range });
            }}
          />
        </div>

        <div className={styles.actions}>
          <button type="button" className={button.button} onClick={onExport}>
            <Icon name="download" />
            Baixar CSV
          </button>
          <button
            type="button"
            className={`${button.button} ${button.icon} ${button.quiet}`}
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
            title={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>
  );
}
