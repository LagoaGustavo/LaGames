import { describe, expect, it } from 'vitest';
import { alvoNativo, focoSumiu } from './foco';

describe('o foco que some com o botão', () => {
  const body = { isConnected: true } as unknown as Element;
  const doc = { body } as unknown as Document;
  Object.assign(body, { ownerDocument: doc });
  const el = (isConnected: boolean, disabled = false) =>
    ({ ownerDocument: doc, isConnected, matches: (s: string) => s === ':disabled' && disabled }) as unknown as Element;

  it('o "Refazer" saiu da página com o foco: volta para o jogo', () => {
    expect(focoSumiu(body, el(false))).toBe(true);
    expect(focoSumiu(null, el(false))).toBe(true);
  });

  it('o botão focado foi desativado: volta para o jogo', () => {
    expect(focoSumiu(body, el(true, true))).toBe(true);
  });

  it('um clique num canto vazio solta o foco, mas quem o tinha continua: fica como está', () => {
    expect(focoSumiu(body, el(true))).toBe(false);
  });

  it('alguém tem o foco, ou ninguém teve: nada a fazer', () => {
    expect(focoSumiu(el(true), el(false))).toBe(false);
    expect(focoSumiu(body, null)).toBe(false);
  });
});

describe('o Espaço num botão é do botão', () => {
  const com = (casa: boolean) => ({ closest: () => (casa ? {} : null) }) as unknown as EventTarget;

  it('botão, link ou campo: a tecla é dele (o Dica abre, não liga o lápis)', () => {
    expect(alvoNativo(com(true))).toBe(true);
  });

  it('a casa do tabuleiro, a página ou nada: o Espaço é o lápis', () => {
    expect(alvoNativo(com(false))).toBe(false);
    expect(alvoNativo(null)).toBe(false);
    expect(alvoNativo({} as EventTarget)).toBe(false);
  });
});
