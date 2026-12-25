import { describe, expect, it } from 'vitest';
import { aoAcaso, formacaoDeMentira, livrePelaRegra } from '../provas/mesa';
import { mulberry32 } from './aleatorio';
import { FORMACOES } from './formacoes';
import { livre, livres, mesaCheia, pares } from './geometria';
import { gerar } from './gerador';

/** Uma fileira de 3 e, meia peça ao lado, uma em cima das duas primeiras. */
const FILEIRA = formacaoDeMentira('fileira', [[0, 0, 0], [2, 0, 0], [4, 0, 0], [1, 0, 1]]);

describe('os vizinhos', () => {
  it('em cima, embaixo e dos lados', () => {
    expect(FILEIRA.acima).toEqual([[3], [3], [], []]);
    expect(FILEIRA.abaixo).toEqual([[], [], [], [0, 1]]);
    expect(FILEIRA.esq).toEqual([[], [0], [1], []]);
    expect(FILEIRA.dir).toEqual([[1], [2], [], []]);
    expect([FILEIRA.n, FILEIRA.largura, FILEIRA.altura, FILEIRA.camadas]).toEqual([4, 6, 2, 2]);
  });

  it('por cima de um buraco, a de cima continua cobrindo o fundo', () => {
    const f = formacaoDeMentira('torre', [[0, 0, 0], [0, 0, 1], [0, 0, 2]]);
    expect(f.acima).toEqual([[1, 2], [2], []]);
    expect(f.cobertos).toEqual([[], [0], [0, 1]]);
    expect(f.abaixo).toEqual([[], [0], [1]]);
    expect(livres(f, Uint8Array.of(1, 0, 1))).toEqual([2]);
  });

  it('a meia altura também encosta; só na quina, não', () => {
    const f = formacaoDeMentira('meia', [[2, 2, 0], [0, 1, 0], [0, 3, 0], [4, 4, 0], [4, 0, 0]]);
    expect(f.esq[0]).toEqual([1, 2]);
    expect(f.dir[0]).toEqual([]);
  });
});

describe('peça livre', () => {
  it('nada em cima e um dos lados vazio', () => {
    const resta = mesaCheia(FILEIRA);
    expect(livres(FILEIRA, resta)).toEqual([2, 3]);
    resta[3] = 0;
    expect(livres(FILEIRA, resta)).toEqual([0, 2]); // a do meio tem os dois lados ocupados
    resta[2] = 0;
    expect(livres(FILEIRA, resta)).toEqual([0, 1]);
    expect(livre(FILEIRA, resta, 2)).toBe(false); // a que já saiu
  });

  it('concorda com a regra escrita de outro jeito, em partidas inteiras de todas as formações', () => {
    const sorteio = mulberry32(11);
    for (const f of FORMACOES) {
      const faces = gerar(f, 6, sorteio);
      const resta = mesaCheia(f);
      for (let ps = pares(f, resta, faces); ps.length; ps = pares(f, resta, faces)) {
        for (let i = 0; i < f.n; i++) expect(livre(f, resta, i)).toBe(livrePelaRegra(f, resta, i));
        const [a, b] = aoAcaso(f, resta, faces, ps, sorteio);
        resta[a] = resta[b] = 0;
      }
    }
  });
});

describe('os pares', () => {
  it('só os iguais e livres, cada um uma vez', () => {
    const f = formacaoDeMentira('soltas', [[0, 0, 0], [4, 0, 0], [8, 0, 0], [12, 0, 0], [12, 0, 1]]);
    expect(pares(f, mesaCheia(f), [5, 5, 7, 5, 5])).toEqual([[0, 1], [0, 4], [1, 4]]);
    expect(pares(f, mesaCheia(f), [1, 2, 3, 4, 5])).toEqual([]);
  });
});
