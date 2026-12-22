import { describe, expect, it } from 'vitest';
import { BARALHO, type Carta } from './cartas';
import { mulberry32 } from './baralho';
import {
  JogadaInvalida,
  aumentoDisponivel,
  decidirOnze,
  jogar,
  novaMao,
  pedidoDisponivel,
  pedir,
  podeCobrir,
  podeJogar,
  responder,
  restantes,
  type Mao,
} from './mao';
import { marcar, novaPartida, proximoLugar, vencedorDaPartida, type Placar } from './placar';

/**
 * Mãos completas, jogadas carta a carta com lugar e posição explícitos, e o resultado conferido
 * à mão (as contas de força estão nos comentários: comum = índice do posto, 4 = 0 … 3 = 9;
 * manilha = 10 + naipe, ouros 10, espadas 11, copas 12, zap 13). Escrito pelo verificador da
 * etapa 1, separado dos testes do construtor.
 */

/** O baralho que, dado a partir de `primeiro`, entrega `maos[lugar]` (na ordem) e a `vira`. */
function baralhoPara(maos: Carta[][], vira: Carta, primeiro: number): Carta[] {
  const baralho: Carta[] = [];
  for (let k = 0; k < 12; k++) baralho.push(maos[(primeiro + k) % 4][Math.floor(k / 4)]);
  baralho.push(vira);
  const usadas = new Set(baralho);
  return [...baralho, ...BARALHO.filter((c) => !usadas.has(c))];
}

function dada(maos: Carta[][], vira: Carta, primeiro: number, placar: Placar = [0, 0]): Mao {
  const mao = novaMao(baralhoPara(maos, vira, primeiro), primeiro, placar);
  expect(mao.maos).toEqual(maos);
  expect(mao.vira).toBe(vira);
  return mao;
}

/** Joga uma vaza inteira: [lugar, posição, coberta?] na ordem; confere a vez antes de cada carta. */
function vaza(mao: Mao, jogadas: [number, number, boolean?][]): Mao {
  for (const [lugar, indice, coberta] of jogadas) {
    expect(mao.vez).toBe(lugar);
    mao = jogar(mao, lugar, indice, coberta ?? false);
  }
  return mao;
}

function recusa(acao: () => unknown, mensagem: string): void {
  expect(acao).toThrow(JogadaInvalida);
  expect(acao).toThrow(mensagem);
}

describe('o "melou" em cada posição, mão inteira', () => {
  it('1ª melou → leva quem ganhar a 2ª (mão = 2, vira 7c, manilhas Q)', () => {
    let mao = dada([['4c', '5e', '6e'], ['5c', '2p', '4e'], ['3o', '5o', '6o'], ['3e', 'Kc', '4o']], '7c', 2);
    // 2: 3o (9) · 3: 3e (9) · 0: 4c (0) · 1: 5c (1) → 9 × 9: melou; abre de novo o 2
    mao = vaza(mao, [[2, 0], [3, 0], [0, 0], [1, 0]]);
    expect(mao.vazas[0]).toMatchObject({ abriu: 2, vencedor: 'empate' });
    expect(mao.fim).toBeNull();
    // 2: 5o (1) · 3: Kc (6) · 0: 5e (1) · 1: 2p (8) → laranja 8 × azul 1
    mao = vaza(mao, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual(['empate', 1]);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
    expect(mao.vez).toBe(1);
    expect(restantes(mao)).toEqual([1, 1, 1, 1]);
  });

  it('1ª e 2ª melaram → quem ganhar a 3ª (mão = 1, vira Ap, manilhas 2)', () => {
    let mao = dada([['4e', '5e', '2o'], ['Ko', 'Jo', '3o'], ['Ke', 'Je', '4o'], ['4c', '5c', '2c']], 'Ap', 1);
    // 1: Ko (6) · 2: Ke (6) · 3: 4c · 0: 4e → 6 × 6: melou
    mao = vaza(mao, [[1, 0], [2, 0], [3, 0], [0, 0]]);
    // 1: Jo (5) · 2: Je (5) · 3: 5c · 0: 5e → melou de novo; abre o 1
    mao = vaza(mao, [[1, 1], [2, 1], [3, 1], [0, 1]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual(['empate', 'empate', null]);
    expect(mao.fim).toBeNull();
    // 1: 3o (9) · 2: 4o (0) · 3: 2c (copas, 12) · 0: 2o (ouros, 10) → laranja
    mao = vaza(mao, [[1, 2], [2, 2], [3, 2], [0, 2]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual(['empate', 'empate', 1]);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
    expect(mao.vez).toBe(3);
  });

  it('ganhou a 1ª e a 2ª melou → quem ganhou a 1ª, sem 3ª (mão = 3, vira 3o, manilhas 4)', () => {
    let mao = dada([['7o', 'Ao', '6o'], ['5e', '7e', '6e'], ['6c', '7c', '5c'], ['4p', 'Ac', '5o']], '3o', 3);
    // 3: 4p (zap, 13) · 0: 7o (3) · 1: 5e (1) · 2: 6c (2) → laranja; abre o 3
    mao = vaza(mao, [[3, 0], [0, 0], [1, 0], [2, 0]]);
    // 3: Ac (7) · 0: Ao (7) · 1: 7e (3) · 2: 7c (3) → 7 × 7: melou
    mao = vaza(mao, [[3, 1], [0, 1], [1, 1], [2, 1]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual([1, 'empate']);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
    expect(mao.vazas).toHaveLength(2);
    expect(mao.maos.map((m) => m[2])).toEqual(['6o', '6e', '5c', '5o']);
  });

  it('1 a 1 e a 3ª melou → quem ganhou a 1ª (mão = 0, vira Kc, manilhas A)', () => {
    let mao = dada([['3o', '4o', '2o'], ['4e', 'Ae', '2e'], ['5c', '5o', '6c'], ['6e', '6o', '7p']], 'Kc', 0);
    // 0: 3o (9) · 1: 4e · 2: 5c · 3: 6e (2) → azul; abre o 0
    mao = vaza(mao, [[0, 0], [1, 0], [2, 0], [3, 0]]);
    // 0: 4o · 1: Ae (espadas, 11) · 2: 5o · 3: 6o → laranja; abre o 1
    mao = vaza(mao, [[0, 1], [1, 1], [2, 1], [3, 1]]);
    // 1: 2e (8) · 2: 6c · 3: 7p · 0: 2o (8) → 8 × 8: melou
    mao = vaza(mao, [[1, 2], [2, 2], [3, 2], [0, 2]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual([0, 1, 'empate']);
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
  });

  it('1 a 1 e a 3ª melou com as quatro cobertas (−1 × −1) → quem ganhou a 1ª', () => {
    let mao = dada([['3o', '4o', '2o'], ['4e', 'Ae', '2e'], ['5c', '5o', '6c'], ['6e', '6o', '7p']], 'Kc', 0);
    mao = vaza(mao, [[0, 0], [1, 0], [2, 0], [3, 0]]);
    mao = vaza(mao, [[0, 1], [1, 1], [2, 1], [3, 1]]);
    mao = vaza(mao, [[1, 2, true], [2, 2, true], [3, 2, true], [0, 2, true]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual([0, 1, 'empate']);
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
  });

  it('as três melaram → ninguém pontua (mão = 2, vira 4p, manilhas 5)', () => {
    let mao = dada([['4c', '6c', '7c'], ['4o', '6o', '7o'], ['3o', '2o', 'Ao'], ['3e', '2e', 'Ae']], '4p', 2);
    mao = vaza(mao, [[2, 0], [3, 0], [0, 0], [1, 0]]); // 3 × 3
    mao = vaza(mao, [[2, 1], [3, 1], [0, 1], [1, 1]]); // 2 × 2
    mao = vaza(mao, [[2, 2], [3, 2], [0, 2], [1, 2]]); // A × A
    expect(mao.vazas.map((v) => v.vencedor)).toEqual(['empate', 'empate', 'empate']);
    expect(mao.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
  });

  it('as três melaram valendo TRUCO: continua ninguém marcando', () => {
    let mao = dada([['4c', '6c', '7c'], ['4o', '6o', '7o'], ['3o', '2o', 'Ao'], ['3e', '2e', 'Ae']], '4p', 2);
    mao = responder(pedir(mao, 2, [4, 7]), 3, 'aceito', [4, 7]);
    expect(mao.valor).toBe(3);
    mao = vaza(mao, [[2, 0], [3, 0], [0, 0], [1, 0]]);
    mao = vaza(mao, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    mao = vaza(mao, [[2, 2], [3, 2], [0, 2], [1, 2]]);
    expect(mao.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    expect(marcar([4, 7], mao.fim!)).toEqual([4, 7]);
  });

  it('parceiros empatados no topo não é "melou": a vaza é da dupla e abre quem jogou primeiro', () => {
    let mao = dada([['3c', '2c', '4o'], ['5o', '6o', '4e'], ['3o', '2o', '4c'], ['6c', '5c', '4p']], 'Qo', 2);
    // vira Q → manilhas J. 2: 3o (9) · 3: 6c · 0: 3c (9) · 1: 5o → azul; abre o 2 (jogou antes do 0)
    mao = vaza(mao, [[2, 0], [3, 0], [0, 0], [1, 0]]);
    expect(mao.vazas[0]).toMatchObject({ vencedor: 0 });
    // 2: 2o (8) · 3: 5c · 0: 2c (8) · 1: 6o → azul de novo: leva sem 3ª
    mao = vaza(mao, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
    expect(mao.vez).toBe(2);
  });
});

describe('mão de onze, mão inteira', () => {
  // vira 2c → manilhas 3. Mão = 1. Azul (0 e 2) tem as cartas boas.
  const MAOS: Carta[][] = [['Ao', 'Ae', 'Ke'], ['4o', '5o', '6o'], ['3p', '3c', 'Ko'], ['4e', '5e', '6e']];

  it('8 a 11: a laranja decide, joga valendo 3, ninguém pede, e perdendo dá 11 a 11 (ferro)', () => {
    const placar: Placar = [8, 11];
    let mao = dada(MAOS, '2c', 1, placar);
    expect(mao).toMatchObject({ especial: 'onze', decisaoOnze: 1, valor: 1 });
    for (const l of [0, 1, 2, 3]) {
      expect(podeJogar(mao, l)).toBe(false);
      expect(pedidoDisponivel(mao, l, placar)).toBeNull();
    }
    recusa(() => decidirOnze(mao, 0, true), 'Quem decide é a dupla que tem 11.');
    recusa(() => decidirOnze(mao, 2, false), 'Quem decide é a dupla que tem 11.');
    mao = decidirOnze(mao, 3, true);
    expect(mao).toMatchObject({ decisaoOnze: null, valor: 3 });
    recusa(() => decidirOnze(mao, 1, false), 'Não há mão de onze para decidir.');
    // 1: 4o · 2: 3p (zap, 13) · 3: 4e · 0: Ao (7) → azul; abre o 2
    expect(pedidoDisponivel(mao, 1, placar)).toBeNull();
    mao = vaza(mao, [[1, 0], [2, 0], [3, 0], [0, 0]]);
    expect(pedidoDisponivel(mao, 2, placar)).toBeNull();
    recusa(() => pedir(mao, 2, placar), 'Na mão de onze e na de ferro não se pede.');
    // na onze a coberta vale (só o ferro a proíbe)
    expect(podeCobrir(mao)).toBe(true);
    // 2: 3c (copas, 12) · 3: 5e · 0: Ae (7) · 1: 5o → azul de novo
    mao = vaza(mao, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 3, motivo: 'vazas' });
    const depois = marcar(placar, mao.fim!);
    expect(depois).toEqual([11, 11]);
    expect(novaMao(BARALHO, proximoLugar(1), depois)).toMatchObject({ especial: 'ferro', decisaoOnze: null });
  });

  it('11 a 10: a azul corre, a laranja leva 1 e a próxima é de ferro', () => {
    const mao = decidirOnze(dada(MAOS, '2c', 1, [11, 10]), 2, false);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'correu' });
    expect(mao.vazas[0].jogadas).toEqual([]);
    expect(marcar([11, 10], mao.fim!)).toEqual([11, 11]);
  });

  it('11 a 4: a azul joga e ganha, fecha 12; 9 a 11 jogando e perdendo, a azul leva 3 e fecha 12', () => {
    let ganha = decidirOnze(dada(MAOS, '2c', 1, [11, 4]), 0, true);
    ganha = vaza(ganha, [[1, 0], [2, 0], [3, 0], [0, 0]]);
    ganha = vaza(ganha, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    expect(vencedorDaPartida(marcar([11, 4], ganha.fim!))).toBe(0);

    let perde = decidirOnze(dada(MAOS, '2c', 1, [9, 11]), 1, true);
    perde = vaza(perde, [[1, 0], [2, 0], [3, 0], [0, 0]]);
    perde = vaza(perde, [[2, 1], [3, 1], [0, 1], [1, 1]]);
    expect(perde.fim).toEqual({ vencedor: 0, tentos: 3, motivo: 'vazas' });
    expect(marcar([9, 11], perde.fim!)).toEqual([12, 11]);
  });
});

describe('mão de ferro, mão inteira', () => {
  it('11 a 11: sem pedido e sem coberta em nenhuma vaza; quem leva a mão leva a partida', () => {
    const placar: Placar = [11, 11];
    // vira 6o → manilhas 7. Mão = 3.
    let mao = dada([['3o', '4e', '5e'], ['6c', '4c', '5c'], ['2o', 'Qc', 'Jc'], ['7p', '4o', '5o']], '6o', 3, placar);
    expect(mao).toMatchObject({ especial: 'ferro', decisaoOnze: null, valor: 1 });
    const semPedido = (m: Mao) => [0, 1, 2, 3].forEach((l) => expect(pedidoDisponivel(m, l, placar)).toBeNull());
    semPedido(mao);
    // 3: 7p (zap) · 0: 3o (9) · 1: 6c · 2: 2o (8) → laranja; abre o 3
    mao = vaza(mao, [[3, 0], [0, 0], [1, 0], [2, 0]]);
    semPedido(mao);
    expect(podeCobrir(mao)).toBe(false);
    recusa(() => jogar(mao, 3, 1, true), 'Na mão de ferro não há carta coberta.');
    // 3: 4o (0) · 0: 4e (0) · 1: 4c (0) · 2: Qc (4) → azul; abre o 2
    mao = vaza(mao, [[3, 1], [0, 1], [1, 1], [2, 1]]);
    semPedido(mao);
    recusa(() => jogar(mao, 2, 2, true), 'Na mão de ferro não há carta coberta.');
    // 2: Jc (5) · 3: 5o · 0: 5e · 1: 5c → azul: 2 a 1
    mao = vaza(mao, [[2, 2], [3, 2], [0, 2], [1, 2]]);
    expect(mao.vazas.map((v) => v.vencedor)).toEqual([1, 0, 0]);
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
    const fim = marcar(placar, mao.fim!);
    expect(fim).toEqual([12, 11]);
    expect(vencedorDaPartida(fim)).toBe(0);
    recusa(() => novaMao(BARALHO, 0, fim), 'A partida já acabou.');
  });

  it('melou nas três: ninguém marca e dá de novo, ainda de ferro', () => {
    let mao = dada([['4c', '6c', '7c'], ['4o', '6o', '7o'], ['3o', '2o', 'Ao'], ['3e', '2e', 'Ae']], '4p', 0, [11, 11]);
    mao = vaza(mao, [[0, 0], [1, 0], [2, 0], [3, 0]]);
    mao = vaza(mao, [[0, 1], [1, 1], [2, 1], [3, 1]]);
    mao = vaza(mao, [[0, 2], [1, 2], [2, 2], [3, 2]]);
    expect(mao.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    const placar = marcar([11, 11], mao.fim!);
    expect(placar).toEqual([11, 11]);
    expect(novaMao(BARALHO, 1, placar).especial).toBe('ferro');
  });
});

describe('pedido inútil numa mão de verdade', () => {
  const MAOS: Carta[][] = [['3o', '5o', '6o'], ['2o', '5e', '6e'], ['4o', '4e', '4c'], ['7o', '7e', '7c']];

  it('9 a 3: TRUCO aparece (9 + 1), a laranja sobe a SEIS (3 + 3), e o NOVE some para a azul (9 + 6)', () => {
    const placar: Placar = [9, 3];
    let mao = dada(MAOS, 'Jo', 0, placar);
    expect(pedidoDisponivel(mao, 0, placar)).toBe(3);
    mao = pedir(mao, 0, placar);
    expect(aumentoDisponivel(mao, 1, placar)).toBe(6);
    mao = responder(mao, 1, 'aumentar', placar);
    expect(aumentoDisponivel(mao, 0, placar)).toBeNull();
    expect(aumentoDisponivel(mao, 2, placar)).toBeNull();
    recusa(() => responder(mao, 2, 'aumentar', placar), 'Subir não muda nada');
    mao = responder(mao, 2, 'aceito', placar);
    expect(mao).toMatchObject({ valor: 6, podeAumentar: 0, vez: 0, pedido: null });
    mao = jogar(mao, 0, 0, false);
    expect(pedidoDisponivel(mao, 1, placar)).toBeNull(); // a laranja pediu o último: não sobe
    mao = jogar(mao, 1, 0, false);
    expect(pedidoDisponivel(mao, 2, placar)).toBeNull(); // a azul aceitou, mas 9 + 6 ≥ 12
    recusa(() => pedir(mao, 2, placar), 'Esse pedido não muda nada');
  });

  it('10 a 10: os dois podem trucar (10 + 1), mas ninguém sobe na resposta (10 + 3)', () => {
    const placar: Placar = [10, 10];
    let mao = dada(MAOS, 'Jo', 1, placar);
    expect(pedidoDisponivel(mao, 1, placar)).toBe(3);
    mao = pedir(mao, 1, placar);
    expect([0, 2].map((l) => aumentoDisponivel(mao, l, placar))).toEqual([null, null]);
    mao = responder(mao, 0, 'aceito', placar);
    mao = jogar(mao, 1, 0, false);
    // a azul aceitou o TRUCO: na vez dela o SEIS seria inútil (10 + 3)
    expect(pedidoDisponivel(mao, 2, placar)).toBeNull();
  });

  it('até o DOZE: com 3, o DOZE some; com 2, aparece (3 + 9 = 12; 2 + 9 = 11)', () => {
    const subir = (placar: Placar) => {
      let mao = pedir(dada(MAOS, 'Jo', 0, placar), 0, placar); // TRUCO da azul
      mao = responder(mao, 1, 'aumentar', placar); // SEIS da laranja
      return responder(mao, 2, 'aumentar', placar); // NOVE da azul
    };
    const comTres = subir([2, 3]);
    expect(comTres.pedido).toMatchObject({ valor: 9, dupla: 0, quem: 2, voltaPara: 0 });
    expect(aumentoDisponivel(comTres, 3, [2, 3])).toBeNull();
    // aceitando o NOVE, a laranja pode subir na vez dela? 3 + 9 ≥ 12: não
    const aceito = jogar(responder(comTres, 3, 'aceito', [2, 3]), 0, 0, false);
    expect(aceito).toMatchObject({ valor: 9, podeAumentar: 1 });
    expect(pedidoDisponivel(aceito, 1, [2, 3])).toBeNull();

    const comDois = subir([3, 2]);
    expect(aumentoDisponivel(comDois, 1, [3, 2])).toBe(12);
  });

  it('9 pontos respondendo a TRUCO: o SEIS! some; aceitando e ganhando, fecha 12', () => {
    const placar: Placar = [0, 9];
    // vira Jo (manilhas K): a laranja tem o 2 e os 7; a azul, 3, 5, 6 e os 4
    let mao = pedir(dada(MAOS, 'Jo', 0, placar), 0, placar);
    expect(aumentoDisponivel(mao, 1, placar)).toBeNull();
    expect(aumentoDisponivel(mao, 3, placar)).toBeNull();
    mao = responder(mao, 3, 'aceito', placar);
    // 0: 3o (9) · 1: 2o (8) · 2: 4o · 3: 7o → azul
    mao = vaza(mao, [[0, 0], [1, 0], [2, 0], [3, 0]]);
    // 0: 5o (1) · 1: 5e (1) · 2: 4e (0) · 3: 7e (3) → laranja
    mao = vaza(mao, [[0, 1], [1, 1], [2, 1], [3, 1]]);
    // 3: 7c (3) · 0: 6o (2) · 1: 6e (2) · 2: 4c (0) → laranja: 2 a 1
    mao = vaza(mao, [[3, 2], [0, 2], [1, 2], [2, 2]]);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 3, motivo: 'vazas' });
    expect(marcar(placar, mao.fim!)).toEqual([0, 12]);
  });
});

describe('correr em cada degrau', () => {
  const MAOS: Carta[][] = [['3o', '5o', '6o'], ['2o', '5e', '6e'], ['4o', '4e', '4c'], ['7o', '7e', '7c']];
  const PLACAR: Placar = [2, 2];

  it('pedidos em vezes separadas: TRUCO, SEIS, NOVE e DOZE, e quem corre dá 1, 3, 6 e 9', () => {
    let mao = dada(MAOS, 'Jo', 0, PLACAR);
    const correr = (m: Mao, quem: number) => responder(m, quem, 'corro', PLACAR).fim!;
    // TRUCO do 0
    mao = pedir(mao, 0, PLACAR);
    expect(correr(mao, 3)).toEqual({ vencedor: 0, tentos: 1, motivo: 'correu' });
    expect(marcar(PLACAR, correr(mao, 3))).toEqual([3, 2]);
    mao = jogar(responder(mao, 3, 'aceito', PLACAR), 0, 0, false);
    // SEIS do 1
    mao = pedir(mao, 1, PLACAR);
    expect(correr(mao, 2)).toEqual({ vencedor: 1, tentos: 3, motivo: 'correu' });
    expect(marcar(PLACAR, correr(mao, 2))).toEqual([2, 5]);
    mao = jogar(responder(mao, 2, 'aceito', PLACAR), 1, 0, false);
    // NOVE do 2
    mao = pedir(mao, 2, PLACAR);
    expect(correr(mao, 1)).toEqual({ vencedor: 0, tentos: 6, motivo: 'correu' });
    expect(marcar(PLACAR, correr(mao, 1))).toEqual([8, 2]);
    mao = jogar(responder(mao, 1, 'aceito', PLACAR), 2, 0, false);
    // DOZE do 3
    mao = pedir(mao, 3, PLACAR);
    expect(correr(mao, 0)).toEqual({ vencedor: 1, tentos: 9, motivo: 'correu' });
    expect(marcar(PLACAR, correr(mao, 0))).toEqual([2, 11]);
    // aceitando o DOZE, a vaza segue valendo 12
    mao = responder(mao, 0, 'aceito', PLACAR);
    expect(mao).toMatchObject({ valor: 12, vez: 3 });
    mao = jogar(mao, 3, 0, false);
    expect(mao.vazas[0].vencedor).toBe(0); // 3o (9) leva
  });

  it('na resposta, subindo: correr do SEIS, do NOVE e do DOZE dá 3, 6 e 9 a quem subiu', () => {
    let mao = pedir(dada(MAOS, 'Jo', 0, PLACAR), 0, PLACAR); // TRUCO da azul
    mao = responder(mao, 3, 'aumentar', PLACAR); // SEIS da laranja
    expect(responder(mao, 0, 'corro', PLACAR).fim).toEqual({ vencedor: 1, tentos: 3, motivo: 'correu' });
    mao = responder(mao, 0, 'aumentar', PLACAR); // NOVE da azul
    expect(responder(mao, 1, 'corro', PLACAR).fim).toEqual({ vencedor: 0, tentos: 6, motivo: 'correu' });
    mao = responder(mao, 1, 'aumentar', PLACAR); // DOZE da laranja
    expect(responder(mao, 2, 'corro', PLACAR).fim).toEqual({ vencedor: 1, tentos: 9, motivo: 'correu' });
    // quem corre não marca nada e a vez não andou
    expect(responder(mao, 2, 'corro', PLACAR).vez).toBe(0);
  });
});

describe('partida curta roteirizada: onze, ferro, fim e revanche', () => {
  it('10 a 8 → 11 a 8 (onze) → corre, corre, corre → 11 a 11 (ferro) → melou → laranja leva → revanche', () => {
    let placar: Placar = [10, 8];
    let lugarDoMao = 0;
    const proxima = (m: Mao) => {
      placar = marcar(placar, m.fim!);
      lugarDoMao = proximoLugar(lugarDoMao);
    };

    // mão normal: a azul ganha as duas primeiras (vira Jo, manilhas K)
    let mao = dada([['3o', '3e', '4o'], ['5o', '5e', '4e'], ['2o', '2e', '4c'], ['6o', '6e', '4p']], 'Jo', lugarDoMao, placar);
    expect(mao.especial).toBeNull();
    mao = vaza(mao, [[0, 0], [1, 0], [2, 0], [3, 0]]);
    mao = vaza(mao, [[0, 1], [1, 1], [2, 1], [3, 1]]);
    proxima(mao);
    expect(placar).toEqual([11, 8]);

    // três mãos de onze em que a azul corre: 9, 10, 11
    for (const esperado of [[11, 9], [11, 10], [11, 11]] as const) {
      mao = novaMao(BARALHO, lugarDoMao, placar);
      expect(mao).toMatchObject({ especial: 'onze', decisaoOnze: 0 });
      proxima(decidirOnze(mao, lugarDoMao % 2 === 0 ? lugarDoMao : proximoLugar(lugarDoMao), false));
      expect(placar).toEqual(esperado);
    }

    // ferro que mela nas três (mão = 0)
    expect(lugarDoMao).toBe(0);
    mao = dada([['4c', '6c', '7c'], ['4o', '6o', '7o'], ['3o', '2o', 'Ao'], ['3e', '2e', 'Ae']], '4p', lugarDoMao, placar);
    expect(mao.especial).toBe('ferro');
    for (let i = 0; i < 3; i++) mao = vaza(mao, [[0, i], [1, i], [2, i], [3, i]]);
    proxima(mao);
    expect(placar).toEqual([11, 11]);

    // ferro de novo (mão = 1): 1: 5p (zap) · 2: 4o · 3: 4c · 0: 3e → laranja; 1: 5c (copas) … → laranja
    mao = dada([['3e', '2e', 'Ae'], ['5p', '5c', '3o'], ['4o', '6o', '7o'], ['4c', '6c', '7c']], '4p', lugarDoMao, placar);
    expect(mao.especial).toBe('ferro');
    mao = vaza(mao, [[1, 0], [2, 0], [3, 0], [0, 0]]);
    mao = vaza(mao, [[1, 1], [2, 1], [3, 1], [0, 1]]);
    expect(mao.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
    proxima(mao);
    expect(placar).toEqual([11, 12]);
    expect(vencedorDaPartida(placar)).toBe(1);
    recusa(() => novaMao(BARALHO, lugarDoMao, placar), 'A partida já acabou.');

    // revanche: placar zerado, o mão sorteado de novo, e a mão volta a ser normal
    const revanche = novaPartida(mulberry32(42));
    expect(revanche.placar).toEqual([0, 0]);
    expect([0, 1, 2, 3]).toContain(revanche.mao);
    expect(novaMao(BARALHO, revanche.mao, revanche.placar).especial).toBeNull();
  });
});
