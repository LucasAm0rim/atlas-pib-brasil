// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshot } from '../data/index.ts';
import { buildHeadline } from '../domain/narrative.ts';
import { App } from './App.tsx';

beforeAll(() => {
  // O jsdom não implementa nenhum dos dois, e os gráficos e o tema dependem deles.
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
  it('abre com a manchete do trimestre mais recente', () => {
    render(<App />);
    const latest = buildHeadline(snapshot, snapshot.periods.length - 1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(latest.title);
  });

  it('muda para a ótica da demanda e registra a escolha na URL', () => {
    render(<App />);
    const perspective = screen.getByRole('radiogroup', { name: 'Ótica do PIB' });
    fireEvent.click(within(perspective).getByRole('radio', { name: 'Demanda' }));

    expect(screen.getByRole('heading', { level: 2, name: /ótica da demanda/ })).toBeDefined();
    expect(window.location.search).toBe('?otica=demanda');
  });

  it('abre no trimestre indicado na URL e volta ao mais recente', () => {
    window.history.replaceState(null, '', '/?trimestre=2020T2');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /^PIB recua .* no 2º trimestre de 2020/,
    );

    fireEvent.click(screen.getByRole('button', { name: /Voltar ao/ }));
    expect(window.location.search).toBe('');
  });

  it('percorre as opções com as setas do teclado', () => {
    render(<App />);
    const measure = screen.getByRole('radiogroup', { name: 'Taxa de crescimento' });
    fireEvent.keyDown(within(measure).getByRole('radio', { checked: true }), {
      key: 'ArrowRight',
    });
    expect(within(measure).getByRole('radio', { checked: true }).textContent).toBe(
      'Em 4 trimestres',
    );
  });

  it('compara os ciclos na série escolhida e registra a escolha na URL', () => {
    render(<App />);
    const control = screen.getByRole('radiogroup', { name: 'Série comparada nos ciclos' });
    expect(screen.getByRole('heading', { level: 2, name: /^O PIB .* 2014$/ })).toBeDefined();
    fireEvent.click(within(control).getByRole('radio', { name: 'Famílias' }));
    expect(
      screen.getByRole('heading', { level: 2, name: /^O consumo das famílias/ }),
    ).toBeDefined();
    expect(window.location.search).toBe('?ciclo=familias');
  });

  it('lista a distância até o pico de todas as atividades', () => {
    render(<App />);
    const table = screen.getByRole('table', { name: 'Distância até o pico' });
    expect(within(table).getAllByRole('row')).toHaveLength(13); // cabeçalho + 12 atividades
  });

  it('exibe todas as atividades do mapa em uma tabela', () => {
    render(<App />);
    const table = screen.getByRole('table', { name: /Por atividade econômica/ });
    expect(within(table).getAllByRole('row')).toHaveLength(16); // cabeçalho + 15 atividades
  });
});
