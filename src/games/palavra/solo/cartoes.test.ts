import { expect, it } from 'vitest';
import { cartaoDaLivre, cartaoDoDia } from './cartoes';
import type { Partida } from './regras';

const HOJE = '2026-12-22';
const partida = (com: Partial<Partida> = {}): Partida => ({ id: 'd:' + HOJE, data: HOJE, secreta: 'lapis', palpites: ['tempo', 'canto'], exigente: false, fim: null, ...com });
/** Título e linha de baixo, sem o espaço que não quebra. */
const lido = ({ titulo, linha }: { titulo: string; linha: string }) => [titulo, linha.replaceAll('\u00a0', ' ')];

it('a palavra do dia: por jogar, no meio, achada e a que não deu', () => {
  expect(lido(cartaoDoDia({ tipo: 'novo', hoje: HOJE, ontem: null }))).toEqual(['Palavra do dia', '22 de dezembro · igual para todos']);
  expect(lido(cartaoDoDia({ tipo: 'noMeio', partida: partida() }))).toEqual(['Continuar a palavra do dia', 'Tentativa 3 de 6']);
  expect(lido(cartaoDoDia({ tipo: 'feito', partida: partida({ palpites: ['tempo', 'canto', 'lapis'], fim: 'acertou' }) }))).toEqual(['Palavra do dia: LÁPIS', 'Achou em 3 de 6. Amanhã tem outra.']);
  expect(lido(cartaoDoDia({ tipo: 'feito', partida: partida({ fim: 'naoDeu' }) }))).toEqual(['Palavra do dia: LÁPIS', 'Amanhã tem outra.']);
});

it('no meio, o cartão não entrega a palavra', () => {
  expect(JSON.stringify(cartaoDoDia({ tipo: 'noMeio', partida: partida() }))).not.toMatch(/l[aá]pis/i);
});

it('o jogo livre: outro, ou o que ficou no meio', () => {
  expect(lido(cartaoDaLivre(null))).toEqual(['Jogo livre', 'Quantas quiser']);
  expect(lido(cartaoDaLivre(partida({ data: undefined, palpites: ['tempo'] })))).toEqual(['Continuar o jogo livre', 'Tentativa 2 de 6']);
});
