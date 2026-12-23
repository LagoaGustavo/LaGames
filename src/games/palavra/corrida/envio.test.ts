import { describe, expect, it } from 'vitest';
import type { Dica } from '../motor/dicas';
import { desfechoDo, type Envio } from './envio';
import type { MinhaCorrida } from './tipos';

const ENVIO: Envio = { corrida: 1, palavra: 2, tentativa: 1, letras: 'canto' };
const lance = (grafia: string) => ({ grafia, dicas: [0, 0, 0, 0, 0] as Dica[] });
const minha = (palavra: number, ...lances: string[]): MinhaCorrida => ({ palavra, lances: lances.map(lance), anterior: null });
const NADA = { avisou: false, voltou: false };

describe('o que houve com o palpite', () => {
  it('aceito: a visão já traz as dicas dele', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo', 'canto'), NADA)).toBe('aceito');
  });

  it('o lugar dele é de outro palpite, dado como perdido e contado depois: as letras voltam', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo', 'senta'), NADA)).toBe('devolvido');
    expect(desfechoDo({ ...ENVIO, letras: 'macas' }, minha(2, 'tempo', 'maçãs'), NADA)).toBe('aceito');
  });

  it('a palavra fechou, por ele ou de outro jeito', () => {
    expect(desfechoDo(ENVIO, minha(3), NADA)).toBe('fechou');
    expect(desfechoDo(ENVIO, minha(4, 'tempo'), { avisou: true, voltou: true })).toBe('fechou');
  });

  it('a jogada de outra pessoa não encerra a espera', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo'), NADA)).toBe('esperando');
  });

  it('recusado: as letras voltam', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo'), { avisou: true, voltou: false })).toBe('devolvido');
  });

  it('caiu antes de chegar: na volta, a visão não traz o palpite, e as letras voltam', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo'), { avisou: false, voltou: true })).toBe('devolvido');
  });

  it('caiu depois de valer: na volta, ele está lá, e não vale duas vezes', () => {
    expect(desfechoDo(ENVIO, minha(2, 'tempo', 'canto'), { avisou: false, voltou: true })).toBe('aceito');
    // Repetido por engano, a sala recusa, mas a visão já o mostra.
    expect(desfechoDo(ENVIO, minha(2, 'tempo', 'canto'), { avisou: true, voltou: false })).toBe('aceito');
  });
});
