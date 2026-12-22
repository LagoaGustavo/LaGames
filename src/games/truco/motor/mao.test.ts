import { describe, expect, it } from 'vitest';
import { BARALHO, type Carta } from './cartas';
import { baralhoEmbaralhado, mulberry32 } from './baralho';
import {
  CORRER_DA_ONZE,
  JogadaInvalida,
  VALE_NA_ONZE,
  aumentoDisponivel,
  decidirMao,
  decidirOnze,
  jogar,
  novaMao,
  pedidoDisponivel,
  pedir,
  podeCobrir,
  podeJogar,
  podeResponder,
  responder,
  restantes,
  type Mao,
  type Resposta,
} from './mao';
import { duplaDe, marcar, novaPartida, proximoLugar, vencedorDaPartida, type Placar } from './placar';
import { PAULISTA } from './variante';

const VIRA: Carta = 'Jo'; // manilhas: os K

/** Um baralho que dá exatamente estas mãos (por lugar) e esta vira, começando por `primeiro`. */
function baralhoCom(maos: Carta[][], vira: Carta, primeiro = 0): Carta[] {
  const usadas = new Set<Carta>([...maos.flat(), vira]);
  const resto = BARALHO.filter((c) => !usadas.has(c));
  const baralho: Carta[] = [];
  for (let lugar = 0; lugar < 4; lugar++) {
    for (let i = 0; i < 3; i++) baralho[4 * i + ((lugar - primeiro + 4) % 4)] = maos[lugar][i];
  }
  baralho[12] = vira;
  resto.forEach((c, k) => (baralho[13 + k] = c));
  return baralho;
}

/**
 * Uma mão com as cartas escolhidas: `maos[lugar][i]` é a carta que o lugar joga na vaza i.
 * Escrita como texto para a tabela ficar legível: 'L0 L1 L2 L3' por vaza.
 */
function maoCom(vazas: [string, string, string], lugarDoMao = 0, placar: Placar = [0, 0], vira: Carta = VIRA): Mao {
  const porVaza = vazas.map((linha) => linha.split(' ') as Carta[]);
  const maos = [0, 1, 2, 3].map((lugar) => porVaza.map((cartas) => cartas[lugar]));
  return novaMao(baralhoCom(maos, vira, lugarDoMao), lugarDoMao, placar);
}

/**
 * Joga o que falta da vaza: cada um, na sua vez, joga a carta da posição da vaza (cobertas: os
 * lugares que jogam de costas).
 */
function jogarVaza(mao: Mao, cobertas: number[] = []): Mao {
  const i = mao.vazas.length - 1;
  while (mao.vazas.length - 1 === i && !mao.fim) mao = jogar(mao, mao.vez, i, cobertas.includes(mao.vez));
  return mao;
}

function jogarAteOFim(mao: Mao): Mao {
  while (!mao.fim) mao = jogarVaza(mao);
  return mao;
}

/** Congela tudo, por dentro: se uma ação mexer na mão recebida, o teste quebra. */
function congelar<T>(valor: T): T {
  if (typeof valor === 'object' && valor !== null) {
    for (const filho of Object.values(valor)) congelar(filho);
    Object.freeze(valor);
  }
  return valor;
}

function recusa(acao: () => unknown, mensagem: string): void {
  expect(acao).toThrow(JogadaInvalida);
  expect(acao).toThrow(mensagem);
}

describe('novaMao', () => {
  it('dá as cartas a partir do mão, que abre a 1ª vaza', () => {
    const baralho = baralhoEmbaralhado(mulberry32(11));
    const mao = novaMao(baralho, 2, [0, 0]);
    expect(mao.maos[2]).toEqual([baralho[0], baralho[4], baralho[8]]);
    expect(mao.vira).toBe(baralho[12]);
    expect(mao.monte).toHaveLength(27);
    expect(mao.vez).toBe(2);
    expect(mao.vazas).toEqual([{ abriu: 2, jogadas: [], vencedor: null }]);
    expect(mao.valor).toBe(1);
    expect(mao.podeAumentar).toBeNull();
    expect(mao.pedido).toBeNull();
    expect(mao.especial).toBeNull();
    expect(mao.decisaoOnze).toBeNull();
    expect(mao.fim).toBeNull();
    expect(restantes(mao)).toEqual([3, 3, 3, 3]);
  });

  it('recebe a variante (a mão começa valendo o 1º degrau da escada)', () => {
    expect(novaMao(BARALHO, 0, [0, 0], { ...PAULISTA, escada: [2, 4, 8, 10, 12] }).valor).toBe(2);
  });

  it.each([
    ['com 39 cartas', BARALHO.slice(1)],
    ['com carta repetida', [...BARALHO.slice(1), BARALHO[2]]],
    ['com carta que não existe', [...BARALHO.slice(1), '8c' as Carta]],
  ])('recusa baralho %s', (_, baralho) => {
    recusa(() => novaMao(baralho, 0, [0, 0]), 'O baralho precisa das 40 cartas');
  });

  it.each([[-1], [4], [1.5]])('recusa o lugar %s', (lugar) => {
    recusa(() => novaMao(BARALHO, lugar, [0, 0]), 'Lugar inválido.');
  });

  it('recusa dar com a partida acabada', () => {
    recusa(() => novaMao(BARALHO, 0, [12, 3]), 'A partida já acabou.');
  });
});

describe('a tabela do "melou", linha por linha', () => {
  it.each([
    // [vencedores das vazas, quem leva]
    [[], null],
    [[0], null],
    [['empate'], null],
    // A ganha a 1ª e a 2ª
    [[0, 0], 0],
    [[1, 1], 1],
    // 1ª melou → quem ganhar a 2ª
    [['empate', 1], 1],
    [['empate', 0], 0],
    // A ganha a 1ª, a 2ª melou → A
    [[0, 'empate'], 0],
    [[1, 'empate'], 1],
    // 1 a 1: decide a 3ª
    [[0, 1], null],
    [[0, 1, 0], 0],
    [[0, 1, 1], 1],
    // 1 a 1 e a 3ª melou → quem ganhou a 1ª
    [[0, 1, 'empate'], 0],
    [[1, 0, 'empate'], 1],
    // 1ª e 2ª melaram → quem ganhar a 3ª
    [['empate', 'empate'], null],
    [['empate', 'empate', 0], 0],
    [['empate', 'empate', 1], 1],
    // as três melaram → ninguém pontua
    [['empate', 'empate', 'empate'], 'empate'],
  ] as const)('vazas %j → %s', (vencedores, leva) => {
    expect(decidirMao(vencedores)).toBe(leva);
  });
});

describe('a tabela do "melou", jogada de verdade', () => {
  it('A ganha a 1ª e a 2ª: leva, sem 3ª vaza (as cartas que sobraram ficam na mão)', () => {
    const fim = jogarAteOFim(maoCom(['3o 5o 6o 7o', '3e 5e 6e 7e', '4o 4e 4c 4p']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual([0, 0]);
    expect(fim.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
    expect(fim.maos.map((m) => m[2])).toEqual(['4o', '4e', '4c', '4p']);
    expect(restantes(fim)).toEqual([1, 1, 1, 1]);
  });

  it('1ª melou → quem ganhar a 2ª', () => {
    const fim = jogarAteOFim(maoCom(['3o 3e 4c 4p', '4o 2e 6c 6p', '5o 5e 6o 6e']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual(['empate', 1]);
    expect(fim.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
  });

  it('1ª e 2ª melaram → quem ganhar a 3ª', () => {
    const fim = jogarAteOFim(maoCom(['3o 3e 4c 4p', '2o 2e 5c 5p', '4o Kp 5o 5e']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual(['empate', 'empate', 1]);
    expect(fim.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
  });

  it('A ganha a 1ª e a 2ª melou → A, sem 3ª vaza', () => {
    const fim = jogarAteOFim(maoCom(['3o 4e 4c 5p', '4o 2e 2c 6p', '5o 5e 6o 6e']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual([0, 'empate']);
    expect(fim.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
  });

  it('1 a 1 e a 3ª melou → quem ganhou a 1ª', () => {
    const fim = jogarAteOFim(maoCom(['3o 4e 4c 5p', '4o 3e 5c 6p', 'Ao Ae 5o 6e']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual([0, 1, 'empate']);
    expect(fim.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
  });

  it('1 a 1 e a 3ª melou, ao contrário: a dupla 1 ganhou a 1ª e leva', () => {
    const fim = jogarAteOFim(maoCom(['4o 3e 4c 5p', '3o 4e 5c 6p', 'Ao Ae 5o 6e']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual([1, 0, 'empate']);
    expect(fim.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
  });

  it('1 a 1 e alguém ganha a 3ª: leva', () => {
    const fim = jogarAteOFim(maoCom(['3o 4e 4c 5p', '4o 3e 5c 6p', 'Ao Ae 5o Kp']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual([0, 1, 1]);
    expect(fim.fim).toEqual({ vencedor: 1, tentos: 1, motivo: 'vazas' });
  });

  it('as três melaram → ninguém pontua', () => {
    const fim = jogarAteOFim(maoCom(['3o 3e 4c 4p', '2o 2e 5c 5p', 'Ao Ae 6c 6p']));
    expect(fim.vazas.map((v) => v.vencedor)).toEqual(['empate', 'empate', 'empate']);
    expect(fim.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    expect(marcar([4, 7], fim.fim!)).toEqual([4, 7]);
  });
});

describe('quem abre cada vaza', () => {
  it('quem ganhou a vaza abre a seguinte', () => {
    // a 1ª é do lugar 3 (zap)
    const mao = jogarVaza(maoCom(['4o 4e 4c Kp', '5o 5e 5c 5p', '6o 6e 6c 6p']));
    expect(mao.vazas[1].abriu).toBe(3);
    expect(mao.vez).toBe(3);
  });

  it('depois de melar, abre de novo quem abriu a melada', () => {
    // o mão é o 1: jogam 1, 2, 3, 0. O 3 do lugar 1 e o 3 do lugar 2 melam.
    const mao = jogarVaza(maoCom(['4o 3e 3c 4p', '5o 5e 5c 5p', '6o 6e 6c 6p'], 1));
    expect(mao.vazas[0]).toMatchObject({ abriu: 1, vencedor: 'empate' });
    expect(mao.vazas[1].abriu).toBe(1);
    expect(mao.vez).toBe(1);
  });

  it('parceiros empatados no topo: abre quem jogou primeiro dos dois', () => {
    // o mão é o 1: jogam 1, 2, 3, 0. Os 3 do lugar 2 e do lugar 0 empatam; o 2 jogou antes.
    const mao = jogarVaza(maoCom(['3o 4e 3c 5p', '5o 6e 5c 6p', '6o 7e 6c 7p'], 1));
    expect(mao.vazas[0]).toMatchObject({ vencedor: 0 });
    expect(mao.vez).toBe(2);
  });

  it('dentro da vaza a vez anda no sentido do jogo: 3 → 0 → 1 → 2', () => {
    let mao = maoCom(['4o 4e 4c 4p', '5o 5e 5c 5p', '6o 6e 6c 6p'], 3);
    const ordem: number[] = [];
    for (let k = 0; k < 4; k++) {
      ordem.push(mao.vez);
      mao = jogar(mao, mao.vez, 0, false);
    }
    expect(ordem).toEqual([3, 0, 1, 2]);
    expect(mao.vazas[0].jogadas.map((j) => j.lugar)).toEqual([3, 0, 1, 2]);
  });
});

describe('jogar', () => {
  const comum = () => maoCom(['3o 5o 6o 7o', 'Kp 5e 6e 7e', '4o 4e 4c 4p']);

  it('tira a carta da posição (as outras ficam onde estavam) e passa a vez', () => {
    const antes = congelar(comum());
    const depois = jogar(antes, 0, 1, false);
    expect(depois.maos[0]).toEqual(['3o', null, '4o']);
    expect(depois.vazas[0].jogadas).toEqual([{ lugar: 0, carta: 'Kp', coberta: false }]);
    expect(depois.vez).toBe(1);
    expect(antes.maos[0]).toEqual(['3o', 'Kp', '4o']);
  });

  it('não é a vez: recusa', () => {
    expect(podeJogar(comum(), 1)).toBe(false);
    expect(podeJogar(comum(), 0)).toBe(true);
    recusa(() => jogar(comum(), 1, 0, false), 'Não é a sua vez.');
  });

  it.each([[3], [-1], [1.5]])('posição %s: recusa', (indice) => {
    recusa(() => jogar(comum(), 0, indice, false), 'Carta inválida.');
  });

  it('carta já jogada: recusa', () => {
    const segunda = jogarVaza(comum());
    recusa(() => jogar(segunda, 0, 0, false), 'Essa carta já foi jogada.');
  });

  it('mão acabada: recusa', () => {
    const fim = jogarAteOFim(comum());
    expect(podeJogar(fim, fim.vez)).toBe(false);
    recusa(() => jogar(fim, fim.vez, 2, false), 'A mão já acabou.');
  });

  it('com pedido aberto: recusa', () => {
    recusa(() => jogar(pedir(comum(), 0, [0, 0]), 0, 0, false), 'Esperando a resposta do pedido.');
  });

  it('recebe a variante: com manilhas fixas, outra carta leva a vaza', () => {
    const fixas = { ...PAULISTA, manilhas: () => ['7o', 'Ae', '7c', '4p'] as Carta[] };
    let mao = maoCom(['3o 5o 6o 4p', '5e 6e 7e Ke', '4o 4e 4c Kp']);
    for (let k = 0; k < 4; k++) mao = jogar(mao, mao.vez, 0, false, fixas);
    expect(mao.vazas[0]).toMatchObject({ vencedor: 1 });
    expect(mao.vez).toBe(3);
  });
});

describe('carta coberta', () => {
  it('na 1ª vaza, nunca', () => {
    const mao = maoCom(['3o 5o 6o 7o', 'Kp 5e 6e 7e', '4o 4e 4c 4p']);
    expect(podeCobrir(mao)).toBe(false);
    recusa(() => jogar(mao, 0, 0, true), 'Carta coberta só na 2ª e na 3ª vaza.');
  });

  it('na 2ª e na 3ª pode, e perde de qualquer carta aberta', () => {
    // o lugar 0 ganha a 1ª; na 2ª ele cobre o zap e o parceiro cobre o 4: o 4 do lugar 1 leva
    let mao = jogarVaza(maoCom(['3o 5o 6o 7o', 'Kp 4e 4c 4p', '2o 5e 6e 7e']));
    expect(podeCobrir(mao)).toBe(true);
    mao = jogarVaza(mao, [0, 2]);
    expect(mao.vazas[1].jogadas[0]).toEqual({ lugar: 0, carta: 'Kp', coberta: true });
    expect(mao.vazas[1]).toMatchObject({ vencedor: 1, abriu: 0 });
    // 1 a 1; na 3ª o lugar 1 abre e cobre também: o 2 do lugar 0 leva
    expect(mao.vez).toBe(1);
    expect(podeCobrir(mao)).toBe(true);
    mao = jogarVaza(mao, [1]);
    expect(mao.vazas[2].jogadas[0]).toEqual({ lugar: 1, carta: '5e', coberta: true });
    expect(mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
  });
});

describe('pedir e responder', () => {
  const nova = () => maoCom(['3o 5o 6o 7o', '2o 5e 6e 7e', '4o 4e 4c 4p']);
  const ZERO: Placar = [0, 0];

  it('quem está na vez pede TRUCO antes de jogar; a carta espera a resposta', () => {
    const mao = congelar(nova());
    expect(pedidoDisponivel(mao, 0, ZERO)).toBe(3);
    expect(pedidoDisponivel(mao, 1, ZERO)).toBeNull();
    const truco = pedir(mao, 0, ZERO);
    expect(truco.pedido).toEqual({ valor: 3, dupla: 0, quem: 0, voltaPara: 0 });
    expect(truco.valor).toBe(1);
    expect(podeJogar(truco, 0)).toBe(false);
    expect(pedidoDisponivel(truco, 0, ZERO)).toBeNull();
  });

  it('responde só a dupla desafiada, qualquer um dos dois', () => {
    const truco = pedir(nova(), 0, ZERO);
    expect([0, 1, 2, 3].map((l) => podeResponder(truco, l))).toEqual([false, true, false, true]);
    recusa(() => responder(truco, 2, 'aceito', ZERO), 'Só a dupla desafiada responde.');
    recusa(() => responder(truco, 0, 'aumentar', ZERO), 'Só a dupla desafiada responde.');
  });

  it('ACEITO: vale 3, a vez volta para quem pediu e só a dupla que aceitou sobe depois', () => {
    const truco = congelar(pedir(nova(), 0, ZERO));
    const aceito = responder(truco, 3, 'aceito', ZERO);
    expect(aceito.valor).toBe(3);
    expect(aceito.pedido).toBeNull();
    expect(aceito.podeAumentar).toBe(1);
    expect(aceito.vez).toBe(0);
    expect(podeJogar(aceito, 0)).toBe(true);
    // quem pediu não pede de novo
    expect(pedidoDisponivel(aceito, 0, ZERO)).toBeNull();
    recusa(() => pedir(aceito, 0, ZERO), 'Agora quem pode subir é a outra dupla.');
    // na vez da dupla que aceitou, aparece o SEIS
    const vezDo1 = jogar(aceito, 0, 0, false);
    expect(pedidoDisponivel(vezDo1, 1, ZERO)).toBe(6);
    // e a mão vencida vale 3
    expect(jogarAteOFim(vezDo1).fim).toEqual({ vencedor: 0, tentos: 3, motivo: 'vazas' });
  });

  it('a segunda resposta (o parceiro, quase junto) é recusada: a primeira vale pela dupla', () => {
    const aceito = responder(pedir(nova(), 0, ZERO), 1, 'aceito', ZERO);
    recusa(() => responder(aceito, 3, 'corro', ZERO), 'Não há pedido para responder.');
  });

  it('CORRO: quem pediu leva o valor anterior e a mão acaba', () => {
    const correu = responder(pedir(nova(), 0, ZERO), 1, 'corro', ZERO);
    expect(correu.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'correu' });
    expect(correu.pedido).toBeNull();
    recusa(() => jogar(correu, 0, 0, false), 'A mão já acabou.');
    expect(pedidoDisponivel(correu, 0, ZERO)).toBeNull();
    recusa(() => pedir(correu, 0, ZERO), 'A mão já acabou.');
  });

  it('aumentar: aceita o pedido e devolve a pergunta um degrau acima', () => {
    const truco = pedir(nova(), 0, ZERO);
    expect(aumentoDisponivel(truco, 1, ZERO)).toBe(6);
    expect(aumentoDisponivel(truco, 2, ZERO)).toBeNull();
    const seis = responder(congelar(truco), 1, 'aumentar', ZERO);
    expect(seis.valor).toBe(3);
    expect(seis.pedido).toEqual({ valor: 6, dupla: 1, quem: 1, voltaPara: 0 });
    // agora responde a dupla que pediu truco
    expect([0, 1, 2, 3].map((l) => podeResponder(seis, l))).toEqual([true, false, true, false]);
    const aceito = responder(seis, 2, 'aceito', ZERO);
    expect(aceito).toMatchObject({ valor: 6, podeAumentar: 0, pedido: null, vez: 0 });
    // quem aceitou o SEIS pode pedir o NOVE na vez dele
    expect(pedidoDisponivel(aceito, 0, ZERO)).toBe(9);
  });

  it('a escada inteira até o DOZE, alternando, e nada acima dele', () => {
    let mao = pedir(nova(), 0, ZERO); // TRUCO
    mao = responder(mao, 1, 'aumentar', ZERO); // SEIS
    mao = responder(mao, 0, 'aumentar', ZERO); // NOVE
    expect(mao.pedido).toMatchObject({ valor: 9, dupla: 0, quem: 0 });
    mao = responder(mao, 3, 'aumentar', ZERO); // DOZE
    expect(mao.pedido).toMatchObject({ valor: 12, dupla: 1, quem: 3 });
    expect(mao.valor).toBe(9);
    expect(aumentoDisponivel(mao, 2, ZERO)).toBeNull();
    recusa(() => responder(mao, 2, 'aumentar', ZERO), 'A mão já vale o máximo.');
    mao = responder(mao, 2, 'aceito', ZERO);
    expect(mao).toMatchObject({ valor: 12, podeAumentar: 0, vez: 0 });
    expect(pedidoDisponivel(mao, 0, ZERO)).toBeNull();
    recusa(() => pedir(mao, 0, ZERO), 'A mão já vale o máximo.');
  });

  it.each([
    // [quantos "aumentar" depois do TRUCO, quem corre, quem leva, quanto]
    [0, 1, 0, 1],
    [1, 0, 1, 3],
    [2, 1, 0, 6],
    [3, 0, 1, 9],
  ])('%i aumento(s) depois do TRUCO e o lugar %i corre: a dupla %i leva %i', (aumentos, corre, leva, tentos) => {
    let mao = pedir(nova(), 0, ZERO);
    for (let k = 0; k < aumentos; k++) mao = responder(mao, k % 2 === 0 ? 1 : 0, 'aumentar', ZERO);
    mao = responder(mao, corre, 'corro', ZERO);
    expect(mao.fim).toEqual({ vencedor: leva, tentos, motivo: 'correu' });
  });

  it('pedidos em degraus separados, cada um na vez de quem aceitou o anterior; correr em cada um', () => {
    const correndo: number[] = [];
    let mao = nova();
    // TRUCO do 0, aceito pelo 1
    correndo.push(responder(pedir(mao, 0, ZERO), 1, 'corro', ZERO).fim!.tentos);
    mao = responder(pedir(mao, 0, ZERO), 1, 'aceito', ZERO);
    mao = jogar(mao, 0, 0, false);
    // SEIS do 1, aceito pelo 2
    correndo.push(responder(pedir(mao, 1, ZERO), 2, 'corro', ZERO).fim!.tentos);
    mao = responder(pedir(mao, 1, ZERO), 2, 'aceito', ZERO);
    mao = jogar(mao, 1, 0, false);
    // NOVE do 2, aceito pelo 3
    correndo.push(responder(pedir(mao, 2, ZERO), 3, 'corro', ZERO).fim!.tentos);
    mao = responder(pedir(mao, 2, ZERO), 3, 'aceito', ZERO);
    mao = jogar(mao, 2, 0, false);
    // DOZE do 3
    expect(pedidoDisponivel(mao, 3, ZERO)).toBe(12);
    correndo.push(responder(pedir(mao, 3, ZERO), 0, 'corro', ZERO).fim!.tentos);
    expect(correndo).toEqual([1, 3, 6, 9]);
  });

  it('pedido inútil não aparece: com 10, o TRUCO aparece; com 9 e valendo 3, não', () => {
    expect(pedidoDisponivel(nova(), 0, [10, 0])).toBe(3);
    const aceito = jogar(responder(pedir(nova(), 0, [9, 0]), 1, 'aceito', [9, 0]), 0, 0, false);
    const vezDo2 = jogar(responder(pedir(aceito, 1, [9, 0]), 2, 'aceito', [9, 0]), 1, 0, false);
    // a dupla 0 aceitou o SEIS: vale 6, com 9 ela já fecha ganhando
    expect(vezDo2.valor).toBe(6);
    expect(pedidoDisponivel(vezDo2, 2, [9, 0])).toBeNull();
    recusa(() => pedir(vezDo2, 2, [9, 0]), 'Esse pedido não muda nada');
  });

  it('recusas de pedir', () => {
    const mao = nova();
    recusa(() => pedir(mao, 1, ZERO), 'Só pede quem está na vez');
    recusa(() => pedir(pedir(mao, 0, ZERO), 0, ZERO), 'Esperando a resposta do pedido.');
  });

  it('recusas de responder', () => {
    const mao = nova();
    recusa(() => responder(mao, 1, 'aceito', ZERO), 'Não há pedido para responder.');
    recusa(() => responder(mao, 1, 'aumentar', ZERO), 'Não há pedido para responder.');
    const truco = pedir(mao, 0, ZERO);
    for (const lugar of [-1, 4, 1.5]) {
      recusa(() => responder(truco, lugar, 'aceito', ZERO), 'Lugar inválido.');
      recusa(() => responder(truco, lugar, 'aumentar', ZERO), 'Lugar inválido.');
    }
    recusa(() => responder(truco, 1, 'talvez' as Resposta, ZERO), 'Resposta inválida.');
  });

  it('recebe a variante', () => {
    const deDois = { ...PAULISTA, escada: [2, 4, 8, 10, 12] };
    const mao = novaMao(BARALHO, 0, ZERO, deDois);
    expect(pedidoDisponivel(mao, 0, ZERO, deDois)).toBe(4);
    const truco = pedir(mao, 0, ZERO, deDois);
    expect(truco.pedido!.valor).toBe(4);
    expect(aumentoDisponivel(truco, 1, ZERO, deDois)).toBe(8);
    expect(responder(truco, 1, 'aumentar', ZERO, deDois).pedido!.valor).toBe(8);
    expect(responder(truco, 1, 'corro', ZERO, deDois).fim!.tentos).toBe(2);
  });
});

describe('mão de onze', () => {
  const onze = (placar: Placar = [11, 5]) => maoCom(['3o 5o 6o 7o', '3e 5e 6e 7e', '4o 4e 4c 4p'], 0, placar);

  it('a dupla com 11 decide antes de qualquer carta; ninguém pede', () => {
    const mao = onze();
    expect(mao.especial).toBe('onze');
    expect(mao.decisaoOnze).toBe(0);
    expect(mao.valor).toBe(1);
    expect(podeJogar(mao, 0)).toBe(false);
    recusa(() => jogar(mao, 0, 0, false), 'A mão de onze ainda está sendo decidida.');
    for (const lugar of [0, 1, 2, 3]) expect(pedidoDisponivel(mao, lugar, [11, 5])).toBeNull();
    recusa(() => pedir(mao, 0, [11, 5]), 'Na mão de onze e na de ferro não se pede.');
    expect(onze([5, 11]).decisaoOnze).toBe(1);
  });

  it('JOGAR: vale 3, sem pedidos; ganhando, a dupla fecha 12', () => {
    const jogando = decidirOnze(congelar(onze()), 2, true);
    expect(jogando).toMatchObject({ decisaoOnze: null, valor: VALE_NA_ONZE, especial: 'onze' });
    expect(VALE_NA_ONZE).toBe(3);
    expect(podeJogar(jogando, 0)).toBe(true);
    expect(pedidoDisponivel(jogando, 0, [11, 5])).toBeNull();
    const fim = jogarAteOFim(jogando);
    expect(fim.fim).toEqual({ vencedor: 0, tentos: 3, motivo: 'vazas' });
    const placar = marcar([11, 5], fim.fim!);
    expect(placar).toEqual([12, 5]);
    expect(vencedorDaPartida(placar)).toBe(0);
  });

  it('JOGAR e perder: os adversários levam 3', () => {
    const jogando = decidirOnze(maoCom(['4o 3e 5o 6o', '4e 3c 5e 6e', '4c 3p 7o 7e'], 0, [11, 5]), 0, true);
    expect(jogarAteOFim(jogando).fim).toEqual({ vencedor: 1, tentos: 3, motivo: 'vazas' });
  });

  it('CORRER: os adversários levam 1 e a mão acaba (dá de novo)', () => {
    const correu = decidirOnze(onze(), 0, false);
    expect(correu.fim).toEqual({ vencedor: 1, tentos: CORRER_DA_ONZE, motivo: 'correu' });
    expect(CORRER_DA_ONZE).toBe(1);
    expect(correu.decisaoOnze).toBeNull();
  });

  it('a primeira decisão vale pela dupla; o outro lado não decide', () => {
    const mao = onze();
    recusa(() => decidirOnze(mao, 1, true), 'Quem decide é a dupla que tem 11.');
    recusa(() => decidirOnze(mao, 3, false), 'Quem decide é a dupla que tem 11.');
    const jogando = decidirOnze(mao, 0, true);
    recusa(() => decidirOnze(jogando, 2, false), 'Não há mão de onze para decidir.');
  });

  it('recusas: mão normal e lugar inválido', () => {
    recusa(() => decidirOnze(maoCom(['3o 5o 6o 7o', '3e 5e 6e 7e', '4o 4e 4c 4p']), 0, true), 'Não há mão de onze para decidir.');
    recusa(() => decidirOnze(onze(), 4, true), 'Lugar inválido.');
  });

  it('melou nas três na mão de onze: ninguém marca e a próxima é de onze de novo', () => {
    const fim = jogarAteOFim(decidirOnze(maoCom(['3o 3e 4c 4p', '2o 2e 5c 5p', 'Ao Ae 6c 6p'], 0, [11, 5]), 0, true));
    expect(fim.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    expect(novaMao(BARALHO, 1, marcar([11, 5], fim.fim!)).especial).toBe('onze');
  });
});

describe('mão de ferro', () => {
  const ferro = (vazas: [string, string, string] = ['3o 5o 6o 7o', '3e 5e 6e 7e', '4o 4e 4c 4p']) => maoCom(vazas, 0, [11, 11]);

  it('11 a 11: sem decisão, sem pedido e sem coberta; joga pela posição', () => {
    const mao = ferro();
    expect(mao).toMatchObject({ especial: 'ferro', decisaoOnze: null, valor: 1 });
    expect(podeJogar(mao, 0)).toBe(true);
    for (const lugar of [0, 1, 2, 3]) expect(pedidoDisponivel(mao, lugar, [11, 11])).toBeNull();
    recusa(() => pedir(mao, 0, [11, 11]), 'Na mão de onze e na de ferro não se pede.');
    const segunda = jogarVaza(mao);
    expect(podeCobrir(segunda)).toBe(false);
    recusa(() => jogar(segunda, segunda.vez, 1, true), 'Na mão de ferro não há carta coberta.');
  });

  it('quem vence a mão vence a partida', () => {
    const fim = jogarAteOFim(ferro());
    expect(fim.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
    const placar = marcar([11, 11], fim.fim!);
    expect(vencedorDaPartida(placar)).toBe(0);
  });

  it('melou nas três: dá de novo, ainda em mão de ferro', () => {
    const fim = jogarAteOFim(ferro(['3o 3e 4c 4p', '2o 2e 5c 5p', 'Ao Ae 6c 6p']));
    expect(fim.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    const placar = marcar([11, 11], fim.fim!);
    expect(placar).toEqual([11, 11]);
    expect(novaMao(BARALHO, 1, placar).especial).toBe('ferro');
  });
});

describe('partidas inteiras sorteadas (propriedade)', () => {
  /** Uma ação válida ao acaso para quem pode agir agora. */
  function acoes(mao: Mao, placar: Placar): (() => Mao)[] {
    const opcoes: (() => Mao)[] = [];
    if (mao.decisaoOnze !== null) {
      for (const lugar of [0, 1, 2, 3].filter((l) => duplaDe(l) === mao.decisaoOnze)) {
        opcoes.push(() => decidirOnze(mao, lugar, true), () => decidirOnze(mao, lugar, true), () => decidirOnze(mao, lugar, false));
      }
    } else if (mao.pedido) {
      for (const lugar of [0, 1, 2, 3].filter((l) => podeResponder(mao, l))) {
        opcoes.push(() => responder(mao, lugar, 'aceito', placar), () => responder(mao, lugar, 'aceito', placar));
        opcoes.push(() => responder(mao, lugar, 'corro', placar));
        if (aumentoDisponivel(mao, lugar, placar) !== null) opcoes.push(() => responder(mao, lugar, 'aumentar', placar));
      }
    } else {
      const lugar = mao.vez;
      mao.maos[lugar].forEach((carta, i) => {
        if (carta === null) return;
        opcoes.push(() => jogar(mao, lugar, i, false));
        if (podeCobrir(mao)) opcoes.push(() => jogar(mao, lugar, i, true));
      });
      if (pedidoDisponivel(mao, lugar, placar) !== null) opcoes.push(() => pedir(mao, lugar, placar));
    }
    return opcoes;
  }

  /** Confere sem o custo do `expect` a cada passo (são dezenas de milhares). */
  function conferir(condicao: boolean, oQue: string): void {
    if (!condicao) throw new Error(`Falhou: ${oQue}`);
  }

  // A cobertura deixa o código mais lento: menos mãos com ela (como os testes de tempo do Sudoku).
  const COBERTURA = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.COBERTURA === '1';
  const MAOS = COBERTURA ? 500 : 2000;

  it(`${MAOS} mãos em partidas sorteadas: nenhuma carta some, toda mão acaba, o placar fecha em 12`, () => {
    const aleatorio = mulberry32(20261220);
    const vistos = { maos: 0, onze: 0, ferro: 0, melouTudo: 0, correu: 0 };
    let partidas = 0;
    while (vistos.maos < MAOS) {
      partidas++;
      let { placar, mao: lugarDoMao } = novaPartida(aleatorio);
      while (vencedorDaPartida(placar) === null) {
        let mao = novaMao(baralhoEmbaralhado(aleatorio), lugarDoMao, placar);
        conferir(new Set([...mao.maos.flat(), mao.vira, ...mao.monte]).size === 40, 'as 40 cartas dadas');
        if (mao.especial === 'onze') vistos.onze++;
        if (mao.especial === 'ferro') vistos.ferro++;
        let passos = 0;
        while (!mao.fim) {
          const opcoes = acoes(congelar(mao), placar);
          conferir(opcoes.length > 0, 'sempre há alguém que pode agir');
          mao = opcoes[Math.floor(aleatorio() * opcoes.length)]();
          conferir(++passos < 40, 'a mão acaba');
          // cada carta dada está numa mão ou na mesa, uma vez só
          const naMesa = mao.vazas.flatMap((v) => v.jogadas.map((j) => j.carta));
          const naMao = mao.maos.flat().filter((c): c is Carta => c !== null);
          conferir(naMesa.length + naMao.length === 12 && new Set([...naMesa, ...naMao]).size === 12, 'nenhuma carta some');
          conferir(mao.vazas.length <= 3, 'no máximo 3 vazas');
          conferir(PAULISTA.escada.includes(mao.valor), 'o valor está na escada');
        }
        if (mao.fim.motivo === 'empate') vistos.melouTudo++;
        if (mao.fim.motivo === 'correu') vistos.correu++;
        if (mao.fim.motivo === 'vazas') conferir(mao.fim.tentos === mao.valor, 'ganhar pelas vazas dá o valor da mão');
        if (mao.especial === 'ferro' && mao.fim.vencedor !== null) {
          conferir(vencedorDaPartida(marcar(placar, mao.fim)) === mao.fim.vencedor, 'quem vence a mão de ferro vence a partida');
        }
        placar = marcar(placar, mao.fim);
        conferir(Math.max(...placar) <= 12, 'o placar mostra no máximo 12');
        lugarDoMao = proximoLugar(lugarDoMao);
        vistos.maos++;
      }
    }
    expect(partidas).toBeGreaterThan(10);
    expect(vistos.onze).toBeGreaterThan(0);
    expect(vistos.ferro).toBeGreaterThan(0);
    expect(vistos.correu).toBeGreaterThan(0);
  }, 60_000);
});
