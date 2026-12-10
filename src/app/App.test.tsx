// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshot } from '../data/index.ts';
import { buildHeadline } from '../domain/narrative.ts';
import { App } from './App.tsx';

beforeAll(() => {
  // jsdom implements neither; charts and the theme hook need both.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('leads with the headline of the latest quarter', () => {
    render(<App />);
    const latest = buildHeadline(snapshot, snapshot.periods.length - 1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(latest.title);
  });

  it('switches to the demand side and records it in the URL', () => {
    render(<App />);
    const perspective = screen.getByRole('radiogroup', { name: 'Ótica do PIB' });
    fireEvent.click(within(perspective).getByRole('radio', { name: 'Demanda' }));

    expect(screen.getByRole('heading', { level: 2, name: /ótica da demanda/ })).toBeDefined();
    expect(window.location.search).toBe('?otica=demanda');
  });

  it('opens on the quarter named in the URL and returns to the latest', () => {
    window.history.replaceState(null, '', '/?trimestre=2020T2');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /^PIB recua .* no 2º trimestre de 2020/,
    );

    fireEvent.click(screen.getByRole('button', { name: /Voltar ao/ }));
    expect(window.location.search).toBe('');
  });

  it('moves between options with the arrow keys', () => {
    render(<App />);
    const measure = screen.getByRole('radiogroup', { name: 'Taxa de crescimento' });
    fireEvent.keyDown(within(measure).getByRole('radio', { checked: true }), {
      key: 'ArrowRight',
    });
    expect(within(measure).getByRole('radio', { checked: true }).textContent).toBe(
      'Em 4 trimestres',
    );
  });

  it('prints every activity of the heatmap as a table', () => {
    render(<App />);
    const table = screen.getByRole('table', { name: /Por atividade econômica/ });
    expect(within(table).getAllByRole('row')).toHaveLength(16); // header + 15 activities
  });
});
