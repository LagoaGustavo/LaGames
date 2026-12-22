import { describe, expect, it } from 'vitest';
import type { Carta } from './cartas';
import { resultadoDaVaza, type Jogada } from './vaza';
import type { Variante } from './variante';

const VIRA: Carta = 'Jo'; // manilhas: os K

/** Monta a vaza a partir de quem abriu, na ordem do jogo. Carta com '*' no fim = coberta. */
function vaza(abriu: number, cartas: string[]): Jogada[] {
  return cartas.map((texto, k) => ({
    lugar: (abriu + k) % 4,
    carta: texto.replace('*', '') as Carta,
    coberta: texto.endsWith('*'),
  }));
}

describe('quem leva a vaza', () => {
  it('a maior carta leva para a dupla de quem jogou', () => {
    expect(resultadoDaVaza(vaza(0, ['4o', '3e', '5c', '6p']), VIRA)).toEqual({ vencedor: 1, abre: 1 });
    expect(resultadoDaVaza(vaza(1, ['4o', '3e', '5c', 'Kp']), VIRA)).toEqual({ vencedor: 0, abre: 0 });
  });

  it('manilha ganha do 3; zap ganha das outras manilhas', () => {
    expect(resultadoDaVaza(vaza(0, ['3o', 'Ko', '3c', '2p']), VIRA)).toEqual({ vencedor: 1, abre: 1 });
    expect(resultadoDaVaza(vaza(0, ['Kc', 'Ko', 'Ke', 'Kp']), VIRA)).toEqual({ vencedor: 1, abre: 3 });
  });

  it('parceiros empatados no topo: a vaza é da dupla e abre quem jogou primeiro dos dois', () => {
    // abriu o 1: jogam 1, 2, 3, 0. Os 3 do lugar 2 e do lugar 0 empatam no topo; o 2 jogou antes.
    expect(resultadoDaVaza(vaza(1, ['4o', '3e', '5c', '3o']), VIRA)).toEqual({ vencedor: 0, abre: 2 });
    // abriu o 3: jogam 3, 0, 1, 2. Os 3 do lugar 3 e do lugar 1 empatam; o 3 jogou antes.
    expect(resultadoDaVaza(vaza(3, ['3o', '4c', '3e', '5p']), VIRA)).toEqual({ vencedor: 1, abre: 3 });
  });

  it('melou: a maior de cada dupla tem o mesmo valor; abre de novo quem abriu a melada', () => {
    expect(resultadoDaVaza(vaza(2, ['3o', '3e', '4c', '5p']), VIRA)).toEqual({ vencedor: 'empate', abre: 2 });
    expect(resultadoDaVaza(vaza(1, ['Ao', '4e', '5c', 'Ap']), VIRA)).toEqual({ vencedor: 'empate', abre: 1 });
  });

  it('melou mesmo com os parceiros também empatados', () => {
    expect(resultadoDaVaza(vaza(0, ['2o', '2e', '2c', '2p']), VIRA)).toEqual({ vencedor: 'empate', abre: 0 });
  });

  it('carta coberta perde de qualquer aberta', () => {
    // o zap coberto não vale nada: o 4 aberto do lugar 1 leva
    expect(resultadoDaVaza(vaza(0, ['Kp*', '4e', '4c*', '4o*']), VIRA)).toEqual({ vencedor: 1, abre: 1 });
  });

  it('todas cobertas: melou', () => {
    expect(resultadoDaVaza(vaza(3, ['Kp*', '4e*', '3c*', '2o*']), VIRA)).toEqual({ vencedor: 'empate', abre: 3 });
  });

  it('recebe a variante', () => {
    const fixas: Variante = { nome: 'fixas', manilhas: () => ['7o', 'Ae', '7c', '4p'], escada: [1, 3, 6, 9, 12] };
    // com as manilhas fixas, o 4 de paus é o zap
    expect(resultadoDaVaza(vaza(0, ['3o', '4p', '3c', '2p']), VIRA, fixas)).toEqual({ vencedor: 1, abre: 1 });
  });
});
