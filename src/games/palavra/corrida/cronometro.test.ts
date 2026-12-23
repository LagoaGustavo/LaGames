import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarCronometro, segundosAte } from './cronometro';

beforeEach(() => void vi.useFakeTimers({ now: 1_000_000 }));
afterEach(() => void vi.useRealTimers());

it('os segundos que faltam: 0 só quando chega a hora', () => {
  expect([3_001, 3_000, 1, 0, -5_000].map((resta) => segundosAte(resta, 0))).toEqual([4, 3, 1, 0, 0]);
});

describe('cronômetro', () => {
  const ligar = (quando: number, ajuste = { ms: 0 }) => {
    const avisos: [number, number, number | null][] = [];
    const relogio = criarCronometro(quando, () => Date.now() + ajuste.ms, (s, antes) => avisos.push([Date.now() - 1_000_000, s, antes]));
    return { relogio, avisos };
  };

  it('avisa na virada exata de cada segundo, até o zero, e para', () => {
    const { relogio, avisos } = ligar(1_002_300);
    relogio.conferir();
    vi.advanceTimersByTime(60_000);
    expect(avisos).toEqual([
      [0, 3, null],
      [300, 2, 3],
      [1_300, 1, 2],
      [2_300, 0, 1],
    ]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('segue o relógio do servidor, também quando o acerto muda no meio', () => {
    const ajuste = { ms: 0 };
    const { relogio, avisos } = ligar(1_010_000, ajuste);
    relogio.conferir();
    ajuste.ms = 5_500;
    relogio.conferir();
    relogio.conferir();
    vi.advanceTimersByTime(500);
    expect(avisos.map(([, s]) => s)).toEqual([10, 5, 4]);
  });

  it('parado, não avisa mais', () => {
    const { relogio, avisos } = ligar(1_005_000);
    relogio.conferir();
    relogio.parar();
    vi.advanceTimersByTime(10_000);
    expect(avisos).toHaveLength(1);
  });
});
