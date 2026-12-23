import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { TAMANHOS, codificar, continuo, decodificar, faseDe, saoVizinhas, vizinhasDe } from './geometria';
import { cobrir } from './gerador';
import { PARES } from './niveis';

/** Um 5×5 em cinco linhas retas. */
const LINHAS = [0, 5, 10, 15, 20].map((i) => [i, i + 1, i + 2, i + 3, i + 4]);
const TEXTO = '5:0LLLL;5LLLL;10LLLL;15LLLL;20LLLL';

describe('vizinhança', () => {
  it('cima, direita, baixo, esquerda, sem sair do tabuleiro', () => {
    const v = vizinhasDe(5);
    expect(v[12]).toEqual([7, 13, 17, 11]);
    expect(v[0]).toEqual([1, 5]);
    expect(v[4]).toEqual([9, 3]);
    expect(v[20]).toEqual([15, 21]);
    expect(v[24]).toEqual([19, 23]);
  });

  it('a lista é guardada, uma por tamanho', () => {
    expect(vizinhasDe(6)).toBe(vizinhasDe(6));
    expect(vizinhasDe(6)).toHaveLength(36);
    expect(vizinhasDe(7)).toHaveLength(49);
  });

  it.each(TAMANHOS)('lado %i: saoVizinhas concorda com a distância entre linhas e colunas', (n) => {
    for (let a = 0; a < n * n; a++) {
      for (let b = 0; b < n * n; b++) {
        const distancia = Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
        expect(saoVizinhas(n, a, b)).toBe(distancia === 1);
        expect(vizinhasDe(n)[a].includes(b)).toBe(distancia === 1);
      }
    }
  });

  it('contínuo: só anda entre vizinhas, e não dá a volta na borda', () => {
    expect(continuo(5, [])).toBe(true);
    expect(continuo(5, [3])).toBe(true);
    expect(continuo(5, [3, 4, 9, 8])).toBe(true);
    expect(continuo(5, [3, 4, 5])).toBe(false);
    expect(continuo(5, [0, 2])).toBe(false);
  });
});

describe('a solução em texto', () => {
  it('escreve como o plano descreve, com os quatro lados', () => {
    expect(codificar(7, [[0, 1, 2, 9], [12, 5, 4, 11]])).toBe('7:0LLS;12NOS');
    expect(codificar(5, LINHAS)).toBe(TEXTO);
  });

  it('a fase são as pontas de cada caminho', () => {
    expect(faseDe(5, LINHAS)).toEqual({ n: 5, pares: [[0, 4], [5, 9], [10, 14], [15, 19], [20, 24]] });
  });

  it('ler o que foi escrito devolve a mesma solução', () => {
    const sorteio = mulberry32(11);
    let conferidas = 0;
    for (const n of TAMANHOS) {
      for (let i = 0; i < 40; i++) {
        const solucao = cobrir(n, PARES[n][1], sorteio);
        if (!solucao) continue;
        expect(decodificar(codificar(n, solucao))).toEqual({ n, solucao });
        conferidas++;
      }
    }
    expect(conferidas).toBeGreaterThan(50);
  });

  it.each<[string, unknown]>([
    ['nada', undefined],
    ['null', null],
    ['número', 5],
    ['objeto', { n: 5 }],
    ['lista com o texto certo dentro', [TEXTO]],
    ['texto vazio', ''],
    ['só o tamanho', '5:'],
    ['tamanho pequeno demais', TEXTO.replace('5:', '4:')],
    ['tamanho com dois dígitos', TEXTO.replace('5:', '10:')],
    ['outro tamanho: não cobre', TEXTO.replace('5:', '6:')],
    ['lado que não existe', TEXTO.replace('0LLLL', '0LLLX')],
    ['letra minúscula', TEXTO.toLowerCase()],
    ['espaço no meio', TEXTO.replace(';', '; ')],
    ['quebra de linha no fim', `${TEXTO}\n`],
    ['ponto e vírgula sobrando', `${TEXTO};`],
    ['caminho sem passos', TEXTO.replace('0LLLL', '0')],
    ['número negativo', TEXTO.replace('0LLLL', '-1LLLL')],
    ['começa fora do tabuleiro', TEXTO.replace('20LLLL', '25LLLL')],
    ['sai por cima', TEXTO.replace('0LLLL', '0NLLL')],
    ['sai por baixo', TEXTO.replace('20LLLL', '20SLLL')],
    ['dá a volta pela direita', TEXTO.replace('0LLLL', '0LLLLL')],
    ['dá a volta pela esquerda', TEXTO.replace('5LLLL', '5OLLL')],
    ['cruza com outro caminho', TEXTO.replace('0LLLL', '0SLLL')],
    ['passa duas vezes na mesma casa', TEXTO.replace('0LLLL', '0LOLL')],
    ['falta uma casa', TEXTO.replace('0LLLL', '0LLL')],
    ['falta um caminho', TEXTO.replace(';20LLLL', '')],
    ['caminho curto demais', TEXTO.replace('0LLLL', '0LL;3L')],
    ['caminhos demais para as cores', `6:${Array.from({ length: 12 }, (_, i) => `${i * 3}LL`).join(';')}`],
  ])('recusa: %s', (_, lixo) => {
    expect(decodificar(lixo)).toBeNull();
  });

  it('texto certo estragado ao acaso nunca lança erro, e o que passa é um tabuleiro inteiro', () => {
    const sorteio = mulberry32(12);
    const letras = '0123456789NLSO:;x ';
    for (let i = 0; i < 5000; i++) {
      const onde = Math.floor(sorteio() * TEXTO.length);
      const letra = letras[Math.floor(sorteio() * letras.length)];
      const lido = decodificar(TEXTO.slice(0, onde) + letra + TEXTO.slice(onde + Math.floor(sorteio() * 3)));
      if (!lido) continue;
      expect(lido.solucao.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: lido.n * lido.n }, (_, c) => c));
      expect(lido.solucao.every((c) => c.length >= 3 && continuo(lido.n, c))).toBe(true);
    }
  });
});
