import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, AcaoInvalida, type Jogador } from '../../core/sala/contrato';
import { mulberry32, type Aleatorio } from './motor/baralho';
import { BARALHO, ehCarta, type Carta } from './motor/cartas';
import { novaMao } from './motor/mao';
import { esperando } from './presenca';
import { anfitriao, estadoInicial, prazoDaMesa, regrasDoTruco } from './regras';
import { EVENTOS_NA_VISAO, TAMANHO_MAXIMO_DA_VISAO, type AcaoDoTruco, type EstadoDoTruco, type MaoDaMesa, type VisaoDoTruco } from './tipos';
import { visao } from './visao';

/**
 * A visão do Truco (design 7.5; plano da Fase 5, etapa 3): casos escolhidos e o teste de
 * propriedade "nunca vaza", em milhares de partidas sorteadas com semente fixa (2.000 no
 * `npm test`; 200 com a cobertura ligada, que é mais lenta; 20.000 com `TRUCO_LONGO=1`).
 */
/** Um relógio de verdade (13 dígitos): o tamanho da visão em bytes depende dele (o `em` dos eventos). */
const INICIO = 1_766_000_000_000;
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu', 'Fabi', 'Gil'];

const CAMPOS_DA_VISAO = [
  'anfitriao',
  'assistindo',
  'espectadoresVeemMaos',
  'esperando',
  'eu',
  'eventos',
  'fase',
  'fila',
  'filaFora',
  'lugares',
  'mao',
  'maoInicial',
  'meuLugar',
  'numeroDaMao',
  'pedidoDeLugar',
  'placar',
  'podeSentar',
  'primeiroDaFila',
  'sentavaAntes',
  'seq',
  'trucosAceitos',
];
const CAMPOS_DA_MAO = [
  'decisaoOnze',
  'especial',
  'fechouEm',
  'fim',
  'maos',
  'minhas',
  'parceiro',
  'pedido',
  'podeAumentar',
  'restantes',
  'valor',
  'vazas',
  'vez',
  'vira',
];

function pessoas(n: number): Jogador[] {
  return NOMES.slice(0, n).map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
}

function baralhoPara(maos: Carta[][], vira: Carta, primeiro: number): Carta[] {
  const baralho: Carta[] = [];
  for (let k = 0; k < 12; k++) baralho.push(maos[(primeiro + k) % 4][Math.floor(k / 4)]);
  baralho.push(vira);
  const usadas = new Set(baralho);
  return [...baralho, ...BARALHO.filter((c) => !usadas.has(c))];
}

/** Uma partida com j1..j4 sentados nos lugares 0..3, e a mão escolhida. */
function emPartida(maos: Carta[][], vira: Carta, placar: [number, number] = [0, 0], extra: Partial<EstadoDoTruco> = {}): EstadoDoTruco {
  const mao = novaMao(baralhoPara(maos, vira, 0), 0, placar);
  return {
    ...estadoInicial(),
    fase: 'partida',
    lugares: ['j1', 'j2', 'j3', 'j4'],
    placar,
    numeroDaMao: 1,
    seq: 1,
    mao: { ...mao, fechouEm: null },
    eventos: [{ n: 1, seq: 1, em: INICIO, tipo: 'deu' }],
    ...extra,
  };
}

const MAOS: Carta[][] = [
  ['3o', '4o', '5o'],
  ['2p', '6o', '7o'],
  ['4c', '6c', 'Kc'],
  ['5c', 'Jo', 'Ko'],
];

function aplicar(estado: EstadoDoTruco, autor: string, acao: AcaoDoTruco, jogadores: Jogador[], agora = INICIO, aleatorio: Aleatorio = mulberry32(1)) {
  return regrasDoTruco.aplicar(estado, acao, { autor, jogadores, agora, aleatorio });
}

/** Todas as cartas que aparecem em qualquer lugar do objeto (o JSON que sai para o celular). */
function cartasEm(valor: unknown, achadas: Set<string> = new Set()): Set<string> {
  if (typeof valor === 'string') {
    if (ehCarta(valor)) achadas.add(valor);
  } else if (Array.isArray(valor)) {
    for (const item of valor) cartasEm(item, achadas);
  } else if (typeof valor === 'object' && valor !== null) {
    for (const item of Object.values(valor)) cartasEm(item, achadas);
  }
  return achadas;
}

describe('a visão campo a campo', () => {
  it('tem exatamente os campos da lista, sem `monte` nem `deixaram`', () => {
    const estado = emPartida(MAOS, '7c');
    for (const id of ['j1', 'j5']) {
      const v = visao(estado, id, pessoas(5), INICIO);
      expect(Object.keys(v).sort()).toEqual(CAMPOS_DA_VISAO);
      expect(Object.keys(v.mao!).sort()).toEqual(CAMPOS_DA_MAO);
      expect(JSON.stringify(v)).not.toMatch(/monte|deixaram/);
    }
    const naMesa = visao(estadoInicial(), 'j1', pessoas(1), INICIO);
    expect(Object.keys(naMesa).sort()).toEqual(CAMPOS_DA_VISAO);
    expect(naMesa.mao).toBeNull();
  });

  it('sentado: a própria mão, as do resto não; quem assiste (ligado): as 4', () => {
    const estado = emPartida(MAOS, '7c');
    const ana = visao(estado, 'j1', pessoas(5), INICIO);
    expect(ana.meuLugar).toBe(0);
    expect(ana.mao!.minhas).toEqual(['3o', '4o', '5o']);
    expect(ana.mao!.maos).toBeNull();
    expect(ana.mao!.parceiro).toBeNull();
    expect([...cartasEm(ana)].sort()).toEqual(['3o', '4o', '5o', '7c']);
    const edu = visao(estado, 'j5', pessoas(5), INICIO);
    expect(edu.meuLugar).toBeNull();
    expect(edu.mao!.minhas).toBeNull();
    expect(edu.mao!.maos).toEqual(MAOS);
    expect(edu.mao!.maos).not.toBe(estado.mao!.maos);
    expect(edu.mao!.restantes).toEqual([3, 3, 3, 3]);
  });

  it('quem assiste com a opção desligada: só a mesa e a vira', () => {
    const estado = emPartida(MAOS, '7c', [0, 0], { espectadoresVeemMaos: false });
    const edu = visao(estado, 'j5', pessoas(5), INICIO);
    expect(edu.mao!.maos).toBeNull();
    expect([...cartasEm(edu)]).toEqual(['7c']);
    expect(edu.espectadoresVeemMaos).toBe(false);
  });

  it('carta coberta: a face só para o lugar que a jogou e para quem assiste vendo as mãos', () => {
    const jogadores = pessoas(5);
    let estado = emPartida(MAOS, '7c');
    for (const [autor, indice] of [['j1', 0], ['j2', 0], ['j3', 0], ['j4', 0]] as const) {
      estado = aplicar(estado, autor, { tipo: 'jogar', indice, coberta: false, seq: estado.seq }, jogadores);
    }
    // Ana levou a 1ª (3o) e abre a 2ª coberta.
    estado = aplicar(estado, 'j1', { tipo: 'jogar', indice: 1, coberta: true, seq: estado.seq }, jogadores);
    const jogada = (v: VisaoDoTruco) => v.mao!.vazas[1].jogadas[0];
    const evento = (v: VisaoDoTruco) => v.eventos.at(-1);
    expect(jogada(visao(estado, 'j1', jogadores, INICIO))).toEqual({ lugar: 0, carta: '4o', coberta: true });
    expect(evento(visao(estado, 'j1', jogadores, INICIO))).toMatchObject({ tipo: 'jogou', carta: '4o', coberta: true });
    for (const outro of ['j2', 'j3', 'j4']) {
      const v = visao(estado, outro, jogadores, INICIO);
      expect(jogada(v)).toEqual({ lugar: 0, carta: null, coberta: true });
      expect(evento(v)).toMatchObject({ tipo: 'jogou', lugar: 0, carta: null, coberta: true });
      expect(cartasEm(v).has('4o')).toBe(false);
    }
    expect(jogada(visao(estado, 'j5', jogadores, INICIO)).carta).toBe('4o');
    const desligada = { ...estado, espectadoresVeemMaos: false };
    expect(jogada(visao(desligada, 'j5', jogadores, INICIO)).carta).toBeNull();
    expect(evento(visao(desligada, 'j5', jogadores, INICIO))).toMatchObject({ carta: null });
  });

  it('o `jogou` só da última jogada, da mão atual; sem mão (fim, mesa), nenhum', () => {
    const jogadores = pessoas(4);
    let estado = emPartida(MAOS, '7c');
    estado = aplicar(estado, 'j1', { tipo: 'jogar', indice: 0, coberta: false, seq: estado.seq }, jogadores);
    expect(visao(estado, 'j2', jogadores, INICIO).eventos.map((e) => e.tipo)).toEqual(['deu', 'jogou']);
    // A carta seguinte: o `jogou` de antes sai (a carta dele já está na vaza).
    estado = aplicar(estado, 'j2', { tipo: 'jogar', indice: 0, coberta: false, seq: estado.seq }, jogadores);
    expect(visao(estado, 'j3', jogadores, INICIO).eventos.map((e) => (e.tipo === 'jogou' ? `jogou ${e.lugar}` : e.tipo))).toEqual(['deu', 'jogou 1']);
    expect(visao(estado, 'j3', jogadores, INICIO).mao!.vazas[0].jogadas.map((j) => j.lugar)).toEqual([0, 1]);
    // A mão acaba (correram) e a próxima é dada.
    estado = aplicar(estado, 'j3', { tipo: 'pedir', seq: estado.seq }, jogadores);
    estado = aplicar(estado, 'j4', { tipo: 'responder', resposta: 'corro', seq: estado.seq }, jogadores);
    expect(visao(estado, 'j2', jogadores, INICIO).eventos.map((e) => e.tipo)).toEqual(['deu', 'pediu', 'respondeu', 'fimDaMao']);
    estado = aplicar(estado, AUTOR_DA_SALA, { tipo: 'prazo' }, jogadores, prazoDaMesa(estado)!);
    expect(visao(estado, 'j2', jogadores, INICIO).eventos.map((e) => e.tipo)).toEqual(['deu', 'pediu', 'respondeu', 'fimDaMao', 'deu']);
    const semMao = { ...estado, fase: 'fim' as const, mao: null, eventos: [{ n: 1, seq: estado.seq, em: 5, tipo: 'jogou' as const, lugar: 0, carta: '3o' as const, coberta: false }] };
    expect(visao(semMao, 'j2', jogadores, INICIO).eventos).toEqual([]);
  });

  it(`só os últimos ${EVENTOS_NA_VISAO} eventos; no fim da partida, o \`fimDaPartida\` vai sempre`, () => {
    const eventos: EstadoDoTruco['eventos'] = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, seq: 1, em: i, tipo: 'visaoDosEspectadores' as const, ver: i % 2 === 0 }));
    const partida = { ...emPartida(MAOS, '7c'), eventos };
    expect(visao(partida, 'j1', pessoas(4), INICIO).eventos.map((e) => e.n)).toEqual(eventos.slice(-EVENTOS_NA_VISAO).map((e) => e.n));
    // No fim: a fila sentando e a visão das mãos ligando e desligando empurrariam o fim para fora.
    const fim: EstadoDoTruco = {
      ...partida,
      fase: 'fim',
      mao: null,
      eventos: [{ n: 1, seq: 1, em: 0, tipo: 'fimDaPartida', vencedor: 1, jogaram: ['j1', 'j2', 'j3', 'j4'] }, ...eventos.map((e) => ({ ...e, n: e.n + 1 }))],
    };
    const v = visao(fim, 'j1', pessoas(4), INICIO).eventos;
    expect(v.map((e) => e.n)).toEqual([1, ...fim.eventos.slice(1 - EVENTOS_NA_VISAO).map((e) => e.n)]);
    expect(v[0]).toEqual(fim.eventos[0]);
    // Com ele entre os últimos, nada muda; fora do fim, ele não volta.
    expect(visao({ ...fim, eventos: fim.eventos.slice(0, 6) }, 'j1', pessoas(4), INICIO).eventos.map((e) => e.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(visao({ ...fim, fase: 'mesa' }, 'j1', pessoas(4), INICIO).eventos.map((e) => e.n)).toEqual(fim.eventos.slice(-EVENTOS_NA_VISAO).map((e) => e.n));
  });

  it('cada tipo de evento sai com os seus campos', () => {
    const eventos: EstadoDoTruco['eventos'] = [
      { n: 1, seq: 1, em: 5, tipo: 'deu' },
      { n: 2, seq: 1, em: 5, tipo: 'ferro' },
      { n: 3, seq: 1, em: 5, tipo: 'onze', dupla: 1 },
      { n: 4, seq: 2, em: 6, tipo: 'decidiu', lugar: 1, jogar: false },
      { n: 5, seq: 3, em: 7, tipo: 'pediu', lugar: 2, valor: 6 },
      { n: 6, seq: 4, em: 8, tipo: 'respondeu', lugar: 3, resposta: 'aceito' },
      { n: 7, seq: 5, em: 9, tipo: 'jogou', lugar: 0, carta: '3o', coberta: false },
      { n: 8, seq: 6, em: 9, tipo: 'vaza', vencedor: 'empate' },
      { n: 9, seq: 6, em: 9, tipo: 'fimDaMao', vencedor: 0, tentos: 3 },
      { n: 10, seq: 7, em: 9, tipo: 'sentou', lugar: 3, quem: 'j5', saiu: 'j4' },
      { n: 11, seq: 7, em: 9, tipo: 'visaoDosEspectadores', ver: false },
      { n: 12, seq: 8, em: 9, tipo: 'fimDaPartida', vencedor: 1, jogaram: ['j1', 'j2', null, 'j4'] },
      { n: 13, seq: 9, em: 9, tipo: 'encerrada' },
    ];
    // Em três visões (cada uma leva só os últimos eventos); o `jogou` é o da última jogada (seq 5).
    for (const [de, ate, seq] of [
      [0, 6, 4],
      [6, 12, 5],
      [12, 13, 9],
    ] as const) {
      const estado: EstadoDoTruco = { ...emPartida(MAOS, '7c'), seq, eventos: eventos.slice(de, ate) };
      expect(visao(estado, 'j1', pessoas(4), INICIO).eventos).toEqual(estado.eventos);
    }
  });

  it('mão de onze: "vale 3" já na decisão; a dupla com 11 vê a mão do parceiro, os outros não', () => {
    const estado = emPartida(MAOS, '7c', [11, 8]);
    expect(estado.mao!.valor).toBe(1);
    const ana = visao(estado, 'j1', pessoas(5), INICIO);
    expect(ana.mao!.valor).toBe(3);
    expect(ana.mao!.decisaoOnze).toBe(0);
    expect(ana.mao!.parceiro).toEqual(MAOS[2]);
    expect(visao(estado, 'j3', pessoas(5), INICIO).mao!.parceiro).toEqual(MAOS[0]);
    for (const id of ['j2', 'j4', 'j5']) expect(visao(estado, id, pessoas(5), INICIO).mao!.parceiro).toBeNull();
    // Decidiram jogar: as cartas do parceiro somem.
    const jogando = aplicar(estado, 'j3', { tipo: 'decidirOnze', jogar: true, seq: estado.seq }, pessoas(5));
    const depois = visao(jogando, 'j1', pessoas(5), INICIO);
    expect(depois.mao!.parceiro).toBeNull();
    expect(depois.mao!.valor).toBe(3);
    expect([...cartasEm(depois)].sort()).toEqual(['3o', '4o', '5o', '7c']);
  });

  it('mão de ferro: ninguém vê mão nenhuma, nem quem assiste; só as posições viradas', () => {
    let estado = emPartida(MAOS, '7c', [11, 11]);
    const jogadores = pessoas(5);
    for (const id of ['j1', 'j2', 'j3', 'j4', 'j5']) {
      const v = visao(estado, id, jogadores, INICIO);
      expect(v.mao!.maos).toBeNull();
      expect([...cartasEm(v)]).toEqual(['7c']);
    }
    expect(visao(estado, 'j1', jogadores, INICIO).mao!.minhas).toEqual({ viradas: [0, 1, 2] });
    expect(visao(estado, 'j5', jogadores, INICIO).mao!.minhas).toBeNull();
    estado = aplicar(estado, 'j1', { tipo: 'jogar', indice: 1, coberta: false, seq: estado.seq }, jogadores);
    const ana = visao(estado, 'j1', jogadores, INICIO);
    expect(ana.mao!.minhas).toEqual({ viradas: [0, 2] });
    // A carta vira ao pousar na mesa: aberta para todos.
    expect([...cartasEm(ana)].sort()).toEqual(['4o', '7c']);
    expect([...cartasEm(visao(estado, 'j5', jogadores, INICIO))].sort()).toEqual(['4o', '7c']);
  });

  it('mão de ferro: quem senta no lugar de quem caiu continua às cegas; quem caiu, assistindo, também', () => {
    let estado = emPartida(MAOS, '7c', [11, 11]);
    const fora = pessoas(5).map((j) => (j.id === 'j4' ? { ...j, conectado: false, foraDesde: INICIO - 20_000 } : j));
    estado = aplicar(estado, 'j5', { tipo: 'sentar', lugar: 3 }, fora);
    const edu = visao(estado, 'j5', fora, INICIO);
    expect(edu.mao!.minhas).toEqual({ viradas: [0, 1, 2] });
    expect([...cartasEm(edu)]).toEqual(['7c']);
    // Duda volta e fica assistindo (com a opção ligada): na mão de ferro, nada.
    const duda = visao(estado, 'j4', pessoas(5), INICIO);
    expect(duda.meuLugar).toBeNull();
    expect([...cartasEm(duda)]).toEqual(['7c']);
  });

  it('mão de onze: quem senta no lugar decide e vê o parceiro; quem perdeu o lugar (opção desligada) não vê nada', () => {
    let estado = emPartida(MAOS, '7c', [8, 11], { espectadoresVeemMaos: false });
    const fora = pessoas(5).map((j) => (j.id === 'j4' ? { ...j, conectado: false, foraDesde: INICIO - 20_000 } : j));
    estado = aplicar(estado, 'j5', { tipo: 'sentar', lugar: 3 }, fora);
    const edu = visao(estado, 'j5', fora, INICIO);
    expect(edu.mao!.minhas).toEqual(MAOS[3]);
    expect(edu.mao!.parceiro).toEqual(MAOS[1]);
    const voltou = pessoas(5);
    expect([...cartasEm(visao(estado, 'j4', voltou, INICIO))]).toEqual(['7c']);
    estado = aplicar(estado, 'j5', { tipo: 'decidirOnze', jogar: true, seq: estado.seq }, voltou);
    expect(estado.mao!.valor).toBe(3);
    expect(visao(estado, 'j5', voltou, INICIO).mao!.parceiro).toBeNull();
  });

  it('quem senta deixa de receber as 4 mãos na hora; quem perde o lugar passa a receber', () => {
    let estado = emPartida(MAOS, '7c');
    let jogadores = pessoas(5).map((j) => (j.id === 'j4' ? { ...j, conectado: false, foraDesde: INICIO - 15_000 } : j));
    expect(visao(estado, 'j5', jogadores, INICIO).mao!.maos).not.toBeNull();
    estado = aplicar(estado, 'j5', { tipo: 'sentar', lugar: 3 }, jogadores);
    const edu = visao(estado, 'j5', jogadores, INICIO);
    expect(edu.meuLugar).toBe(3);
    expect(edu.mao!.maos).toBeNull();
    expect(edu.mao!.minhas).toEqual(MAOS[3]);
    // Duda volta: vira espectadora e vê as mãos (a opção está ligada).
    jogadores = pessoas(5);
    expect(visao(estado, 'j4', jogadores, INICIO).mao!.maos).toEqual(MAOS);
    // Duda pede o lugar; Edu devolve: agora é ele quem assiste.
    estado = aplicar(estado, 'j4', { tipo: 'pedirLugar', lugar: 3 }, jogadores);
    estado = aplicar(estado, 'j5', { tipo: 'cederLugar' }, jogadores);
    expect(visao(estado, 'j4', jogadores, INICIO).mao!.maos).toBeNull();
    expect(visao(estado, 'j5', jogadores, INICIO).mao!.maos).toEqual(MAOS);
  });

  it('presença: ausente, esperando, podeSentar e assistindo com a tolerância de 15 s', () => {
    const estado = emPartida(MAOS, '7c', [0, 0], { fila: ['j6', 'j5', 'j7'] });
    const jogadores = pessoas(7).map((j) => {
      if (j.id === 'j2') return { ...j, conectado: false, foraDesde: INICIO - 14_999 };
      if (j.id === 'j4') return { ...j, conectado: false, foraDesde: INICIO - 15_000 };
      if (j.id === 'j6') return { ...j, conectado: false, foraDesde: INICIO - 3_000 };
      if (j.id === 'j7') return { ...j, conectado: false, foraDesde: INICIO - 99_000 };
      return j;
    });
    const edu = visao(estado, 'j5', jogadores, INICIO);
    expect(edu.lugares).toEqual([
      { id: 'j1', ausente: false },
      { id: 'j2', ausente: false },
      { id: 'j3', ausente: false },
      { id: 'j4', ausente: true },
    ]);
    expect(edu.esperando).toEqual([3]);
    expect(edu.podeSentar).toEqual([3]);
    // Sem lugar e não fora: Edu e Fabi (fora há 3 s, ainda na tolerância). Gil está fora.
    expect(edu.assistindo).toEqual(['j5', 'j6']);
    // Na fila, quem está ○ é pulado (apagado).
    expect(edu.primeiroDaFila).toBe('j5');
    expect(edu.filaFora).toEqual(['j6', 'j7']);
    expect(edu.fila).toEqual(['j6', 'j5', 'j7']);
    // Sentado não "pode sentar".
    expect(visao(estado, 'j1', jogadores, INICIO).podeSentar).toEqual([]);
    // Sem o relógio, quem está ○ já conta como fora.
    expect(visao(estado, 'j5', jogadores).esperando).toEqual([1, 3]);
    // Quem nem está na lista da sala também.
    const semJ1 = jogadores.filter((j) => j.id !== 'j1');
    expect(visao(estado, 'j5', semJ1, INICIO).esperando).toEqual([0, 3]);
    expect(visao(estado, 'j5', semJ1, INICIO).lugares[0]).toEqual({ id: 'j1', ausente: true });
  });

  it('podeSentar e esperando na mesa de arrumar e no fim', () => {
    const naMesa: EstadoDoTruco = { ...estadoInicial(), lugares: ['j1', null, 'j3', null] };
    const jogadores = pessoas(5).map((j) => (j.id === 'j3' ? { ...j, conectado: false, foraDesde: INICIO - 60_000 } : j));
    const v = visao(naMesa, 'j5', jogadores, INICIO);
    expect(v.podeSentar).toEqual([1, 3]);
    expect(v.esperando).toEqual([]);
    expect(v.lugares[2]).toEqual({ id: 'j3', ausente: true });
    expect(v.lugares[1]).toEqual({ id: null, ausente: false });
    expect(v.primeiroDaFila).toBeNull();
    const noFim: EstadoDoTruco = { ...naMesa, fase: 'fim', placar: [12, 7], trucosAceitos: 3, numeroDaMao: 14 };
    const fim = visao(noFim, 'j5', jogadores, INICIO);
    expect(fim.podeSentar).toEqual([]);
    expect(fim).toMatchObject({ placar: [12, 7], trucosAceitos: 3, numeroDaMao: 14, fase: 'fim' });
  });

  it('anfitrião, pedido de lugar, pedido de truco e fim de mão saem copiados', () => {
    const base = emPartida(MAOS, '7c');
    const estado: EstadoDoTruco = {
      ...base,
      pedidoDeLugar: { quem: 'j5', lugar: 2, recusadoEm: 77 },
      mao: { ...(base.mao as MaoDaMesa), pedido: { valor: 6, dupla: 1, quem: 3, voltaPara: 1 }, fim: { vencedor: 1, tentos: 3, motivo: 'correu' }, fechouEm: 99 },
    };
    const jogadores = pessoas(5).map((j) => (j.id === 'j1' ? { ...j, conectado: false, foraDesde: INICIO - 20_000 } : j));
    const v = visao(estado, 'j3', jogadores, INICIO);
    expect(v.anfitriao).toBe('j2');
    expect(v.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 2, recusadoEm: 77 });
    expect(v.pedidoDeLugar).not.toBe(estado.pedidoDeLugar);
    expect(v.mao!.pedido).toEqual({ valor: 6, dupla: 1, quem: 3, voltaPara: 1 });
    expect(v.mao!.fim).toEqual({ vencedor: 1, tentos: 3, motivo: 'correu' });
    expect(v.mao!.fechouEm).toBe(99);
    expect(v.eu).toBe('j3');
  });
});

/* ------------------------------------------------------------------ "Nunca vaza" */

/** O Vitest roda em Node, mas o `tsconfig` do app não conhece o `process`. */
const AMBIENTE = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
/** `TRUCO_LONGO=1`: o modo longo (no PowerShell, `$env:TRUCO_LONGO=1; npx vitest run src/games/truco`). */
const LONGO = Boolean(AMBIENTE.TRUCO_LONGO);
const PARTIDAS = LONGO ? 20_000 : AMBIENTE.COBERTURA === '1' ? 200 : 2_000;

/**
 * O oráculo: se quem está no `lugar` (null: quem assiste) pode ver `carta` agora, tirado do
 * estado verdadeiro, sem passar pela visão. Sentado: a vira, as abertas na mesa, as que o seu
 * lugar cobriu, a própria mão (fora do ferro) e a do parceiro na decisão da onze. Quem assiste:
 * a vira e as abertas; com a opção ligada e fora do ferro, também as 4 mãos e as cobertas.
 */
function oraculo(estado: EstadoDoTruco): (lugar: number | null, carta: string) => boolean {
  const mao = estado.mao;
  if (mao === null) return () => false;
  const abertas = new Set<string>([mao.vira]);
  const cobertas = new Map<string, number>();
  for (const vaza of mao.vazas) for (const j of vaza.jogadas) (j.coberta ? cobertas.set(j.carta, j.lugar) : abertas.add(j.carta));
  const ferro = mao.especial === 'ferro';
  const veAsMaos = estado.espectadoresVeemMaos && !ferro;
  return (lugar, carta) => {
    if (abertas.has(carta)) return true;
    if (lugar === null) return veAsMaos && (cobertas.has(carta) || mao.maos.some((m) => m.includes(carta as Carta)));
    if (cobertas.get(carta) === lugar) return true;
    if (!ferro && mao.maos[lugar].includes(carta as Carta)) return true;
    return mao.decisaoOnze === lugar % 2 && mao.maos[(lugar + 2) % 4].includes(carta as Carta);
  };
}

const CARTAS: ReadonlySet<string> = new Set(BARALHO);

/**
 * Percorre tudo o que vai no JSON para o celular (a visão é um objeto simples, sem `toJSON`) e
 * chama `vazou` para cada carta fora de `pode`. É o `cartasEm` sem criar listas no caminho: o
 * teste de propriedade passa por milhões de visões.
 */
function procurarCartas(valor: unknown, pode: (carta: string) => boolean, vazou: (carta: string) => void): void {
  if (typeof valor === 'string') {
    if (CARTAS.has(valor) && !pode(valor)) vazou(valor);
  } else if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) procurarCartas(valor[i], pode, vazou);
  } else if (typeof valor === 'object' && valor !== null) {
    const objeto = valor as Record<string, unknown>;
    for (const chave in objeto) procurarCartas(objeto[chave], pode, vazou);
  }
}

function mesmasCartas(a: readonly (string | null)[], b: readonly (string | null)[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

interface Contagem {
  passos: number;
  visoes: number;
  partidas: number;
  onze: number;
  ferro: number;
  cobertas: number;
  sentouNoLugar: number;
  cedeu: number;
  revancheComFila: number;
  desligada: number;
  pausas: number;
  /** A maior visão (o JSON, em bytes) e onde foi. */
  maiorVisao: number;
  ondeAMaior: string;
}

/**
 * Uma partida sorteada, do lobby ao fim (e às vezes a revanche), com quedas, voltas, gente
 * sentando no lugar de quem caiu, pedidos de lugar, a fila e a opção das mãos ligando e
 * desligando. A cada passo aceito, confere a visão de todos na sala.
 */
function jogarPartida(semente: number, contagem: Contagem, falhas: string[]): void {
  const rnd = mulberry32(semente);
  const sorte = (p: number) => rnd() < p;
  const umDe = <T,>(lista: readonly T[]): T => lista[Math.floor(rnd() * lista.length)];
  let agora = INICIO;
  let jogadores = pessoas(4 + Math.floor(rnd() * 3));
  let estado = estadoInicial();
  // Estilo da partida: quanto se truca (pouco truco passa mais pela onze e pelo ferro).
  const vontadeDeTrucar = umDe([0, 0.15, 0.4, 0.7]);

  const conferir = (passo: string) => {
    contagem.passos++;
    const mao = estado.mao;
    const pode = oraculo(estado);
    const assistindo = jogadores
      .filter((p) => !estado.lugares.includes(p.id) && (p.conectado || agora - (p.foraDesde as number) < 15_000))
      .map((p) => p.id)
      .join();
    for (const j of jogadores) {
      contagem.visoes++;
      const v = visao(estado, j.id, jogadores, agora);
      const bytes = new TextEncoder().encode(JSON.stringify(v)).length;
      if (bytes > contagem.maiorVisao) {
        contagem.maiorVisao = bytes;
        contagem.ondeAMaior = `semente ${semente}, ${passo}, ${j.id}`;
      }
      const indice = estado.lugares.indexOf(j.id);
      const lugar = indice < 0 ? null : indice;
      procurarCartas(
        v,
        (carta) => pode(lugar, carta),
        (carta) => falhas.push(`semente ${semente}, ${passo}: ${j.id} (lugar ${lugar}) viu ${carta}`),
      );
      if (Object.keys(v).length !== CAMPOS_DA_VISAO.length) falhas.push(`semente ${semente}, ${passo}: campos da visão`);
      if (v.assistindo.join() !== assistindo) falhas.push(`semente ${semente}, ${passo}: assistindo errado`);
      if (v.mao === null || mao === null) continue;
      if (Object.keys(v.mao).length !== CAMPOS_DA_MAO.length) falhas.push(`semente ${semente}, ${passo}: campos da mão`);
      if (lugar !== null && v.mao.maos !== null) falhas.push(`semente ${semente}, ${passo}: ${j.id} sentado recebeu maos`);
      // E a visão não é vazia: quem pode ver, vê.
      if (lugar !== null && mao.especial !== 'ferro' && !mesmasCartas(v.mao.minhas as (string | null)[], mao.maos[lugar])) {
        falhas.push(`semente ${semente}, ${passo}: ${j.id} não recebeu a própria mão`);
      }
      if (lugar === null && estado.espectadoresVeemMaos && mao.especial !== 'ferro' && !mao.maos.every((m, l) => mesmasCartas(v.mao!.maos![l], m))) {
        falhas.push(`semente ${semente}, ${passo}: ${j.id} assistindo não recebeu as mãos`);
      }
    }
  };

  /** Tenta a ação; aceita, confere as visões. */
  const tentar = (autor: string, acao: AcaoDoTruco, passo: string): boolean => {
    try {
      estado = regrasDoTruco.aplicar(estado, acao, { autor, jogadores, agora, aleatorio: rnd });
    } catch (erro) {
      if (erro instanceof AcaoInvalida) return false;
      throw erro;
    }
    conferir(passo);
    return true;
  };

  const quemArruma = () => anfitriao(jogadores, agora)!;
  const sentados = () => estado.lugares.filter((id): id is string => id !== null);
  const semLugar = () => jogadores.filter((j) => !estado.lugares.includes(j.id));
  const sair = (id: string) => {
    jogadores = jogadores.map((j) => (j.id === id ? { id, nome: j.nome, conectado: false, foraDesde: agora } : j));
  };
  const voltar = (id: string) => {
    jogadores = jogadores.map((j) => (j.id === id ? { id, nome: j.nome, conectado: true } : j));
  };

  // Arrumando a mesa: cada um senta num lugar vazio sorteado; quem sobra às vezes fica de próximo.
  for (const j of jogadores.slice(0, 4)) tentar(j.id, { tipo: 'sentar', lugar: umDe([0, 1, 2, 3].filter((l) => estado.lugares[l] === null)) }, 'sentar');
  for (const j of semLugar()) if (sorte(0.6)) tentar(j.id, { tipo: 'entrarNaFila' }, 'fila');
  if (sorte(0.5)) tentar('j1', { tipo: 'sortearDuplas' }, 'sortear');
  if (sorte(0.3)) tentar('j1', { tipo: 'verMaosEspectadores', ver: false }, 'desligar');
  tentar('j1', { tipo: 'comecar' }, 'comecar');

  let revanches = 0;
  for (let passo = 0; passo < 4_000; passo++) {
    agora += 500 + Math.floor(rnd() * 1_500);
    if (estado.fase === 'mesa') {
      // Encerraram: todos voltam e o anfitrião começa de novo.
      for (const j of jogadores) if (!j.conectado) voltar(j.id);
      for (const j of semLugar()) if (estado.lugares.includes(null)) tentar(j.id, { tipo: 'sentar', lugar: estado.lugares.indexOf(null) }, 'sentar');
      tentar(quemArruma(), { tipo: 'comecar' }, 'recomecar');
      continue;
    }
    if (estado.fase === 'fim') {
      contagem.partidas++;
      if (revanches > 0 || sorte(0.7)) return;
      revanches++;
      for (const j of jogadores) if (!j.conectado) voltar(j.id);
      // Às vezes alguém dá o lugar, e a fila (com alguém fora, pulado) entra na revanche.
      if (semLugar().length > 0 && sorte(0.7)) {
        for (const j of semLugar()) if (!estado.fila.includes(j.id)) tentar(j.id, { tipo: 'entrarNaFila' }, 'fila');
        tentar(umDe(sentados()), { tipo: 'levantar' }, 'levantar');
        if (estado.fila.length > 1 && sorte(0.5)) sair(estado.fila[0]);
      }
      const vazio = estado.lugares.includes(null);
      if (tentar(quemArruma(), { tipo: 'revanche' }, 'revanche') && vazio) contagem.revancheComFila++;
      if (estado.fase === 'fim') {
        // Ninguém presente para o lugar vago: muda a mesa (e o laço senta quem estiver lá).
        for (const j of jogadores) if (!j.conectado) voltar(j.id);
        tentar(quemArruma(), { tipo: 'mudarMesa' }, 'mudarMesa');
      }
      continue;
    }

    const mao = estado.mao!;
    const espera = esperando(estado, jogadores, agora);

    // Acontecimentos da mesa (quedas, voltas, lugares, a opção das mãos), de vez em quando.
    const r = rnd();
    if (r < 0.03) {
      const alguem = umDe(jogadores.filter((j) => j.conectado));
      if (alguem) sair(alguem.id);
      conferir('saiu');
      continue;
    }
    if (r < 0.06 && jogadores.some((j) => !j.conectado)) {
      if (sorte(0.5)) agora += 15_000; // passou da tolerância
      else voltar(umDe(jogadores.filter((j) => !j.conectado)).id);
      conferir('presença');
      continue;
    }
    if (r < 0.075) {
      if (tentar(quemArruma(), { tipo: 'verMaosEspectadores', ver: !estado.espectadoresVeemMaos }, 'ver mãos') && !estado.espectadoresVeemMaos) contagem.desligada++;
      continue;
    }
    if (r < 0.09) {
      const quem = umDe(semLugar().filter((j) => j.conectado));
      if (quem && tentar(quem.id, { tipo: 'pedirLugar', lugar: Math.floor(rnd() * 4) }, 'pedirLugar')) {
        const dono = estado.lugares[estado.pedidoDeLugar!.lugar]!;
        if (sorte(0.6)) {
          if (tentar(dono, { tipo: 'cederLugar' }, 'cederLugar')) contagem.cedeu++;
        } else tentar(dono, { tipo: 'manterLugar' }, 'manterLugar');
      }
      continue;
    }
    if (r < 0.1) {
      const quem = umDe(semLugar());
      if (quem) tentar(quem.id, { tipo: estado.fila.includes(quem.id) ? 'sairDaFila' : 'entrarNaFila' }, 'fila');
      continue;
    }
    if (r < 0.1015) {
      tentar(quemArruma(), { tipo: 'encerrar' }, 'encerrar');
      continue;
    }

    if (mao.fim) {
      agora = Math.max(agora, prazoDaMesa(estado)!);
      tentar(AUTOR_DA_SALA, { tipo: 'prazo' }, 'prazo');
      if (estado.mao?.especial === 'onze' && estado.mao.vazas[0].jogadas.length === 0) contagem.onze++;
      if (estado.mao?.especial === 'ferro' && estado.mao.vazas[0].jogadas.length === 0) contagem.ferro++;
      continue;
    }
    if (espera.length > 0) {
      contagem.pausas++;
      // A mesa parou: um espectador senta no lugar, ou quem caiu volta.
      const quem = semLugar().find((j) => j.conectado);
      if (quem && sorte(0.5)) {
        if (tentar(quem.id, { tipo: 'sentar', lugar: umDe(espera) }, 'sentar no lugar')) contagem.sentouNoLugar++;
      } else {
        voltar(estado.lugares[umDe(espera)]!);
        conferir('voltou');
      }
      continue;
    }

    const seq = estado.seq;
    const lugares = estado.lugares as string[];
    if (mao.decisaoOnze !== null) {
      tentar(lugares[mao.decisaoOnze + 2 * Math.floor(rnd() * 2)], { tipo: 'decidirOnze', jogar: sorte(0.8), seq }, 'decidirOnze');
    } else if (mao.pedido) {
      const quem = lugares[(mao.pedido.quem + 1 + 2 * Math.floor(rnd() * 2)) % 4];
      const resposta = umDe(['aceito', 'aceito', 'corro', 'aumentar'] as const);
      if (!tentar(quem, { tipo: 'responder', resposta, seq }, 'responder')) tentar(quem, { tipo: 'responder', resposta: 'aceito', seq }, 'responder');
    } else if (sorte(vontadeDeTrucar) && tentar(lugares[mao.vez], { tipo: 'pedir', seq }, 'pedir')) {
      // pediu
    } else {
      const posicoes = mao.maos[mao.vez].flatMap((c, i) => (c === null ? [] : [i]));
      const coberta = mao.vazas.length > 1 && mao.especial !== 'ferro' && sorte(0.25);
      if (tentar(lugares[mao.vez], { tipo: 'jogar', indice: umDe(posicoes), coberta, seq }, 'jogar') && coberta) contagem.cobertas++;
    }
  }
  falhas.push(`semente ${semente}: a partida não acabou em 4.000 passos`);
}

describe('o tamanho da visão (design 7.9)', () => {
  it('16 na sala (o limite), a fila cheia e ids de 3 dígitos: a visão de quem assiste cabe em 2 KB', () => {
    // A sala que já girou bastante (ids j100 em diante); 4 sentados e os outros 12 na fila, ○ há 14 s
    // (ainda na tolerância: entram em `assistindo`, `fila` e `filaFora`), com um pedido de lugar aberto.
    const ids = Array.from({ length: 16 }, (_, i) => `j${100 + i}`);
    const jogadores: Jogador[] = ids.map((id, i) => (i < 4 ? { id, nome: `Pessoa ${i}`, conectado: true } : { id, nome: `Pessoa ${i}`, conectado: false, foraDesde: INICIO - 14_000 }));
    const lugares = ids.slice(0, 4);
    let estado = emPartida(MAOS, '7c', [5, 4], { lugares, fila: ids.slice(4), deixaram: ids.slice(4, 8) });
    // Uma vaza e meia jogadas, com o SEIS pedido: a mão cheia (cartas nas mãos, na mesa e o pedido).
    const jogar = (lugar: number, indice: number) => {
      estado = aplicar(estado, lugares[lugar], { tipo: 'jogar', indice, coberta: false, seq: estado.seq }, jogadores);
    };
    estado = aplicar(estado, lugares[0], { tipo: 'pedir', seq: estado.seq }, jogadores);
    estado = aplicar(estado, lugares[1], { tipo: 'responder', resposta: 'aceito', seq: estado.seq }, jogadores);
    // Até a vez ser da dupla que aceitou (a que pode pedir o SEIS), com 5 ou mais cartas jogadas.
    for (let vez = 0; vez < 5 || estado.mao!.vez % 2 === 0; vez++) jogar(estado.mao!.vez, estado.mao!.maos[estado.mao!.vez].findIndex((c) => c !== null));
    // O SEIS pedido, esperando a resposta.
    estado = aplicar(estado, lugares[estado.mao!.vez], { tipo: 'pedir', seq: estado.seq }, jogadores);
    // Uma sala que já jogou muito: o `seq` com 4 dígitos.
    estado = { ...estado, seq: estado.seq + 1_000, numeroDaMao: 99, pedidoDeLugar: { quem: ids[15], lugar: 2, recusadoEm: INICIO } };
    // Os eventos mais longos da partida: `sentou` com quem saiu e a volta, com `n` de 5 dígitos.
    const sentou = (k: number): EstadoDoTruco['eventos'][number] => ({ n: 10_000 + k, seq: estado.seq, em: INICIO + k, tipo: 'sentou', lugar: 3, quem: ids[9], saiu: ids[10], volta: true });
    estado = { ...estado, eventos: Array.from({ length: 16 }, (_, k) => sentou(k)) };
    const v = visao(estado, ids[15], jogadores, INICIO);
    expect(v.assistindo).toHaveLength(12);
    expect(v.filaFora).toHaveLength(12);
    expect(v.mao!.maos).not.toBeNull();
    const bytes = new TextEncoder().encode(JSON.stringify(v)).length;
    expect(bytes).toBeLessThanOrEqual(TAMANHO_MAXIMO_DA_VISAO);
  });
});

describe('"nunca vaza"', () => {
  it('o oráculo e a busca pegam um vazamento (senão o teste não provaria nada)', () => {
    const estado = emPartida(MAOS, '7c');
    const pode = oraculo(estado);
    const vazadas: string[] = [];
    const ana = visao(estado, 'j1', pessoas(5), INICIO);
    procurarCartas({ ...ana, escondido: { aqui: [null, 'Kc'] } }, (c) => pode(0, c), (c) => vazadas.push(c));
    expect(vazadas).toEqual(['Kc']);
    expect([pode(0, '3o'), pode(0, '7c'), pode(1, '3o'), pode(2, '3o')]).toEqual([true, true, false, false]);
    expect(pode(null, 'Kc')).toBe(true);
    expect(oraculo({ ...estado, espectadoresVeemMaos: false })(null, 'Kc')).toBe(false);
    expect(oraculo({ ...estado, mao: null })(0, '7c')).toBe(false);
  });

  it(
    `${PARTIDAS} partidas sorteadas: ninguém recebe carta que não pode ver`,
    () => {
      const contagem: Contagem = {
        passos: 0,
        visoes: 0,
        partidas: 0,
        onze: 0,
        ferro: 0,
        cobertas: 0,
        sentouNoLugar: 0,
        cedeu: 0,
        revancheComFila: 0,
        desligada: 0,
        pausas: 0,
        maiorVisao: 0,
        ondeAMaior: '',
      };
      const falhas: string[] = [];
      for (let semente = 1; semente <= PARTIDAS && falhas.length < 10; semente++) jogarPartida(semente, contagem, falhas);
      expect(falhas).toEqual([]);
      // O sorteio passou por tudo o que importa (senão o teste não provaria nada).
      expect(contagem.partidas).toBeGreaterThanOrEqual(PARTIDAS);
      for (const chave of ['onze', 'ferro', 'cobertas', 'sentouNoLugar', 'cedeu', 'revancheComFila', 'desligada', 'pausas'] as const) {
        expect(contagem[chave], chave).toBeGreaterThan(0);
      }
      // E nenhuma visão passa de 2 KB (design 7.9), com até 7 na sala, a fila e as 4 mãos de quem assiste.
      if (LONGO || AMBIENTE.TRUCO_TAMANHO) console.log('nunca vaza:', contagem);
      expect(contagem.maiorVisao, contagem.ondeAMaior).toBeLessThanOrEqual(TAMANHO_MAXIMO_DA_VISAO);
    },
    LONGO ? 600_000 : 60_000,
  );
});
