import { describe, expect, it } from 'vitest';
import { LONGO, PESADO } from '../provas/longo';
import { aoAcaso, formacaoDeMentira } from '../provas/mesa';
import { mulberry32 } from './aleatorio';
import { FORMACOES } from './formacoes';
import { mesaCheia, pares } from './geometria';
import { gerar } from './gerador';
import { ALGORITMO, NIVEIS, VERSOES, armadilha, jogar, regrasDaVersao, solta } from './niveis';

const V1 = regrasDaVersao(1);

describe('as versões do sorteio', () => {
  it('a tabela está em ordem e o jogo livre usa a mais nova', () => {
    for (let i = 1; i < VERSOES.length; i++) {
      expect(VERSOES[i].versao).toBeGreaterThan(VERSOES[i - 1].versao);
      expect(VERSOES[i].desde > VERSOES[i - 1].desde).toBe(true);
    }
    expect(ALGORITMO).toBe(Math.max(...VERSOES.map((v) => v.versao)));
    expect(() => regrasDaVersao(0)).toThrow('desconhecida');
  });

  it('versão 1: as faixas do estudo, coladas e sem buraco', () => {
    expect(NIVEIS.map((nivel) => [V1.faixas[nivel].de, V1.faixas[nivel].ate])).toEqual([[0, 0], [1, 10], [11, 24]]);
    expect([V1.partidas, V1.teto, V1.desenhos]).toEqual([24, 200, 36]);
    expect(NIVEIS.map((nivel) => [48, 50, 70, 72].map(V1.faixas[nivel].quartetos))).toEqual([[0, 0, 0, 0], [6, 6, 8, 9], [12, 12, 17, 18]]);
  });

  it('versão 2: a primeira, só com o Fácil e com mais formações', () => {
    const v2 = regrasDaVersao(2);
    expect([V1.tamanhos, V1.niveis]).toEqual([['curta', 'media'], ['facil', 'medio', 'dificil']]);
    expect([v2.desde, v2.tamanhos, v2.niveis]).toEqual(['2026-12-26', ['curta', 'media'], ['facil']]);
    expect(v2.faixas.facil.quartetos(72)).toBe(0);
    expect([v2.desenhos, v2.jogador]).toEqual([36, V1.jogador]);
  });

  it('os desenhos chegam para a maior mesa do Fácil', () => {
    for (const v of VERSOES) for (const f of [...v.formacoes.curta, ...v.formacoes.media]) expect(f.n / 2).toBeLessThanOrEqual(v.desenhos);
  });
});

describe('os jogadores simulados', () => {
  it('conta as peças que um par solta, sem mexer na mesa', () => {
    const fileira = formacaoDeMentira('fileira', [[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0], [8, 0, 0], [0, 0, 1]]);
    const resta = mesaCheia(fileira);
    expect(solta(fileira, resta, [4, 5])).toBe(2); // a 0, que estava coberta, e a 3
    expect(resta).toEqual(mesaCheia(fileira));
    resta[1] = resta[2] = resta[5] = 0;
    expect(solta(fileira, resta, [0, 4])).toBe(0); // a 3 já estava livre
  });

  it('o atento prefere o par sem risco ao que solta mais', () => {
    // O desenho 1 está todo livre; o 0 tem uma cópia presa no meio da fileira.
    const f = formacaoDeMentira('escolha', [[0, 0, 0], [2, 0, 0], [4, 0, 0], [8, 0, 0], [12, 0, 0], [16, 0, 0]]);
    const faces = [0, 0, 0, 0, 1, 1];
    for (let semente = 0; semente < 20; semente++) {
      expect(V1.jogador(f, mesaCheia(f), faces, pares(f, mesaCheia(f), faces), mulberry32(semente))).toEqual([4, 5]);
    }
  });

  it('a partida acaba limpa ou travada, e guarda as jogadas', () => {
    const f = formacaoDeMentira('torre e soltas', [[0, 0, 0], [0, 0, 1], [4, 0, 0], [8, 0, 0]]);
    const trava = jogar(f, [0, 0, 1, 1], aoAcaso, mulberry32(1));
    expect(trava).toEqual({ limpou: false, resta: Uint8Array.from([1, 1, 0, 0]), jogadas: [[2, 3]] });
    const limpa = jogar(f, [0, 1, 1, 0], aoAcaso, mulberry32(1));
    expect(limpa).toEqual({ limpou: true, resta: new Uint8Array(4), jogadas: [[1, 2], [0, 3]] });
    expect([armadilha(f, [0, 0, 1, 1], V1, mulberry32(1)), armadilha(f, [0, 1, 1, 0], V1, mulberry32(1))]).toEqual([24, 0]);
  });
});

describe('Fácil', () => {
  it('nunca trava, nem tirando qualquer par que se vê', PESADO, () => {
    const sorteio = mulberry32(2026);
    for (const f of FORMACOES) {
      for (let k = 0; k < (LONGO ? 5000 : 40); k++) {
        const faces = gerar(f, V1.faixas.facil.quartetos(f.n), sorteio);
        expect(jogar(f, faces, aoAcaso, sorteio).limpou).toBe(true);
      }
    }
  });
});
