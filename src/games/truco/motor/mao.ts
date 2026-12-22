/**
 * A mão inteira do Truco Paulista (design 7.3): dar, jogar (aberta ou coberta), pedir, responder,
 * a decisão da mão de onze, a mão de ferro e o fim. Tudo puro: cada ação recebe a mão e devolve
 * uma mão nova (a recebida não muda) ou lança `JogadaInvalida`.
 *
 * O "melou" (vaza empatada) segue a tabela da UFFS, confirmada pelo dono (estudo 9.0):
 *
 * | Vazas                                  | Quem leva a mão           |
 * |----------------------------------------|---------------------------|
 * | A ganha a 1ª e a 2ª                    | A (não há 3ª)             |
 * | 1ª melou                               | quem ganhar a 2ª          |
 * | 1ª e 2ª melaram                        | quem ganhar a 3ª          |
 * | A ganha a 1ª, a 2ª melou               | A (não há 3ª)             |
 * | 1 a 1 e a 3ª melou                     | quem ganhou a 1ª          |
 * | as três melaram                        | ninguém pontua            |
 *
 * As cartas ficam nas posições em que foram dadas (null = já jogada): as ações apontam a posição
 * (0, 1, 2), nunca a carta, e na mão de ferro dá para jogar sem saber qual é.
 */
import { BARALHO, CARTAS_NA_MAO, LUGARES, ehCarta, type Carta } from './cartas';
import { dar } from './baralho';
import { duplaPodePedir, pedidoInutil, proximoValor, valorAoCorrer } from './escada';
import { duplaDaOnze, duplaDe, especialDoPlacar, outraDupla, proximoLugar, vencedorDaPartida, type Dupla, type Placar } from './placar';
import { resultadoDaVaza, type Jogada, type VencedorDaVaza } from './vaza';
import { PAULISTA, type Variante } from './variante';

/** Recusa de uma ação que as regras do Truco não deixam. As regras online a traduzem em AcaoInvalida. */
export class JogadaInvalida extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'JogadaInvalida';
  }
}

/** Mão de onze: a dupla com 11 que decide jogar joga valendo 3. */
export const VALE_NA_ONZE = 3;

/** Mão de onze: a dupla com 11 que corre dá 1 tento aos adversários. */
export const CORRER_DA_ONZE = 1;

export interface Vaza {
  /** Quem jogou a primeira carta da vaza. */
  abriu: number;
  jogadas: Jogada[];
  /** null enquanto a vaza não fechou. */
  vencedor: VencedorDaVaza | null;
}

export interface Pedido {
  /** O valor que a mão passa a ter se aceitarem (3, 6, 9 ou 12). */
  valor: number;
  /** A dupla que pediu; responde a outra. */
  dupla: Dupla;
  /** Quem gritou (no "aumentar", quem respondeu subindo). */
  quem: number;
  /** De quem é a vez quando o pedido se resolve: quem pediu primeiro, antes de jogar a carta. */
  voltaPara: number;
}

export interface FimDaMao {
  /** null quando as três melaram: ninguém pontua. */
  vencedor: Dupla | null;
  tentos: number;
  motivo: 'vazas' | 'correu' | 'empate';
}

export type Especial = null | 'onze' | 'ferro';

export type Resposta = 'aceito' | 'corro' | 'aumentar';

export interface Mao {
  vira: Carta;
  /** SEGREDO: nunca sai do servidor. */
  monte: Carta[];
  /** Por lugar, as 3 posições fixas (null = já jogada). */
  maos: (Carta | null)[][];
  /** As vazas até agora; a última é a que está sendo jogada (ou a que fechou a mão). */
  vazas: Vaza[];
  vez: number;
  valor: number;
  /** Alternância: null deixa qualquer dupla pedir; senão, só a dupla que aceitou o último pedido. */
  podeAumentar: Dupla | null;
  pedido: Pedido | null;
  especial: Especial;
  /** A dupla com 11 que ainda decide se joga a mão de onze. */
  decisaoOnze: Dupla | null;
  fim: FimDaMao | null;
}

type Avaliacao = { ok: true; valor: number } | { ok: false; motivo: string };

function lugarValido(lugar: number): boolean {
  return Number.isInteger(lugar) && lugar >= 0 && lugar < LUGARES;
}

/**
 * Dá uma mão nova a partir de um baralho já embaralhado (`baralhoEmbaralhado`), começando por
 * `lugarDoMao`, que também abre a 1ª vaza. O placar diz se é mão de onze ou de ferro.
 */
export function novaMao(baralho: readonly Carta[], lugarDoMao: number, placar: Placar, variante: Variante = PAULISTA): Mao {
  if (baralho.length !== BARALHO.length || !baralho.every(ehCarta) || new Set(baralho).size !== BARALHO.length) {
    throw new JogadaInvalida('O baralho precisa das 40 cartas, sem repetir.');
  }
  if (!lugarValido(lugarDoMao)) throw new JogadaInvalida('Lugar inválido.');
  if (vencedorDaPartida(placar) !== null) throw new JogadaInvalida('A partida já acabou.');
  const { maos, vira, monte } = dar(baralho, lugarDoMao);
  return {
    vira,
    monte,
    maos,
    vazas: [{ abriu: lugarDoMao, jogadas: [], vencedor: null }],
    vez: lugarDoMao,
    valor: variante.escada[0],
    podeAumentar: null,
    pedido: null,
    especial: especialDoPlacar(placar),
    decisaoOnze: duplaDaOnze(placar),
    fim: null,
  };
}

/**
 * Quem leva a mão pelas vazas fechadas até agora (a tabela do "melou" acima): a dupla, 'empate'
 * (as três melaram, ninguém pontua) ou null se a mão continua.
 */
export function decidirMao(vencedores: readonly VencedorDaVaza[]): Dupla | 'empate' | null {
  const [primeira, segunda, terceira] = vencedores;
  if (segunda === undefined) return null;
  if (primeira !== 'empate') {
    if (segunda === primeira || segunda === 'empate') return primeira;
    // 1 a 1: decide a 3ª; se ela melar, leva quem ganhou a 1ª.
    if (terceira === undefined) return null;
    return terceira === 'empate' ? primeira : terceira;
  }
  // A 1ª melou: leva quem ganhar a 2ª; melou de novo, a 3ª decide (melou nas três: ninguém).
  if (segunda !== 'empate') return segunda;
  return terceira ?? null;
}

/** Coberta só na 2ª e na 3ª vaza, e nunca na mão de ferro. */
export function podeCobrir(mao: Mao): boolean {
  return mao.especial !== 'ferro' && mao.vazas.length > 1;
}

function motivoParaNaoJogar(mao: Mao, lugar: number): string | null {
  if (mao.fim) return 'A mão já acabou.';
  if (mao.decisaoOnze !== null) return 'A mão de onze ainda está sendo decidida.';
  if (mao.pedido) return 'Esperando a resposta do pedido.';
  if (lugar !== mao.vez) return 'Não é a sua vez.';
  return null;
}

/** Se `lugar` pode jogar uma carta agora. */
export function podeJogar(mao: Mao, lugar: number): boolean {
  return motivoParaNaoJogar(mao, lugar) === null;
}

/** Joga a carta da posição `indice` (0, 1, 2) da mão de `lugar`, aberta ou coberta. */
export function jogar(mao: Mao, lugar: number, indice: number, coberta: boolean, variante: Variante = PAULISTA): Mao {
  const motivo = motivoParaNaoJogar(mao, lugar);
  if (motivo) throw new JogadaInvalida(motivo);
  if (!Number.isInteger(indice) || indice < 0 || indice >= CARTAS_NA_MAO) throw new JogadaInvalida('Carta inválida.');
  const carta = mao.maos[lugar][indice];
  if (carta === null) throw new JogadaInvalida('Essa carta já foi jogada.');
  if (coberta && !podeCobrir(mao)) {
    throw new JogadaInvalida(mao.especial === 'ferro' ? 'Na mão de ferro não há carta coberta.' : 'Carta coberta só na 2ª e na 3ª vaza.');
  }

  const maos = mao.maos.map((cartas, l) => (l === lugar ? cartas.map((c, i) => (i === indice ? null : c)) : cartas));
  const anteriores = mao.vazas.slice(0, -1);
  const atual = mao.vazas[mao.vazas.length - 1];
  const jogadas = [...atual.jogadas, { lugar, carta, coberta }];
  if (jogadas.length < LUGARES) {
    return { ...mao, maos, vazas: [...anteriores, { ...atual, jogadas }], vez: proximoLugar(lugar) };
  }

  const { vencedor, abre } = resultadoDaVaza(jogadas, mao.vira, variante);
  const vazas = [...anteriores, { ...atual, jogadas, vencedor }];
  const decisao = decidirMao(vazas.map((v) => v.vencedor as VencedorDaVaza));
  if (decisao === null) {
    return { ...mao, maos, vazas: [...vazas, { abriu: abre, jogadas: [], vencedor: null }], vez: abre };
  }
  const fim: FimDaMao =
    decisao === 'empate' ? { vencedor: null, tentos: 0, motivo: 'empate' } : { vencedor: decisao, tentos: mao.valor, motivo: 'vazas' };
  return { ...mao, maos, vazas, vez: abre, fim };
}

function avaliarPedido(mao: Mao, lugar: number, placar: Placar, variante: Variante): Avaliacao {
  if (mao.fim) return { ok: false, motivo: 'A mão já acabou.' };
  if (mao.especial) return { ok: false, motivo: 'Na mão de onze e na de ferro não se pede.' };
  if (mao.pedido) return { ok: false, motivo: 'Esperando a resposta do pedido.' };
  if (lugar !== mao.vez) return { ok: false, motivo: 'Só pede quem está na vez, antes de jogar.' };
  const dupla = duplaDe(lugar);
  if (!duplaPodePedir(mao.podeAumentar, dupla)) return { ok: false, motivo: 'Agora quem pode subir é a outra dupla.' };
  const valor = proximoValor(mao.valor, variante);
  if (valor === null) return { ok: false, motivo: 'A mão já vale o máximo.' };
  if (pedidoInutil(placar, dupla, mao.valor)) return { ok: false, motivo: 'Esse pedido não muda nada: ganhando a mão, vocês já fecham o jogo.' };
  return { ok: true, valor };
}

/** O pedido que `lugar` pode fazer agora (3 = TRUCO, 6, 9, 12), ou null: o botão não aparece. */
export function pedidoDisponivel(mao: Mao, lugar: number, placar: Placar, variante: Variante = PAULISTA): number | null {
  const avaliacao = avaliarPedido(mao, lugar, placar, variante);
  return avaliacao.ok ? avaliacao.valor : null;
}

/** Quem está na vez pede (TRUCO, SEIS, NOVE ou DOZE), antes de jogar a carta. */
export function pedir(mao: Mao, lugar: number, placar: Placar, variante: Variante = PAULISTA): Mao {
  const avaliacao = avaliarPedido(mao, lugar, placar, variante);
  if (!avaliacao.ok) throw new JogadaInvalida(avaliacao.motivo);
  return { ...mao, pedido: { valor: avaliacao.valor, dupla: duplaDe(lugar), quem: lugar, voltaPara: mao.vez } };
}

function motivoParaNaoResponder(mao: Mao, lugar: number): string | null {
  if (!lugarValido(lugar)) return 'Lugar inválido.';
  if (!mao.pedido) return 'Não há pedido para responder.';
  if (duplaDe(lugar) === mao.pedido.dupla) return 'Só a dupla desafiada responde.';
  return null;
}

function avaliarAumento(mao: Mao, lugar: number, placar: Placar, variante: Variante): Avaliacao {
  const motivo = motivoParaNaoResponder(mao, lugar);
  if (motivo) return { ok: false, motivo };
  const pedido = mao.pedido as Pedido;
  const valor = proximoValor(pedido.valor, variante);
  if (valor === null) return { ok: false, motivo: 'A mão já vale o máximo.' };
  if (pedidoInutil(placar, duplaDe(lugar), pedido.valor)) {
    return { ok: false, motivo: 'Subir não muda nada: aceitando, vocês já fecham o jogo.' };
  }
  return { ok: true, valor };
}

/** Se `lugar` (da dupla desafiada) pode responder ao pedido aberto. */
export function podeResponder(mao: Mao, lugar: number): boolean {
  return motivoParaNaoResponder(mao, lugar) === null;
}

/** O valor do "aumentar" na resposta (SEIS!, NOVE!, DOZE!), ou null: o botão some. */
export function aumentoDisponivel(mao: Mao, lugar: number, placar: Placar, variante: Variante = PAULISTA): number | null {
  const avaliacao = avaliarAumento(mao, lugar, placar, variante);
  return avaliacao.ok ? avaliacao.valor : null;
}

/**
 * A dupla desafiada responde (a primeira resposta vale pela dupla):
 * - aceito: a mão passa a valer o pedido; só a dupla que aceitou pode subir depois;
 * - corro: quem pediu leva o valor anterior e a mão acaba;
 * - aumentar: aceita o pedido e devolve a pergunta um degrau acima.
 */
export function responder(mao: Mao, lugar: number, resposta: Resposta, placar: Placar, variante: Variante = PAULISTA): Mao {
  if (resposta === 'aumentar') {
    const avaliacao = avaliarAumento(mao, lugar, placar, variante);
    if (!avaliacao.ok) throw new JogadaInvalida(avaliacao.motivo);
    const pedido = mao.pedido as Pedido;
    const dupla = duplaDe(lugar);
    return {
      ...mao,
      valor: pedido.valor,
      podeAumentar: dupla,
      pedido: { valor: avaliacao.valor, dupla, quem: lugar, voltaPara: pedido.voltaPara },
    };
  }
  const motivo = motivoParaNaoResponder(mao, lugar);
  if (motivo) throw new JogadaInvalida(motivo);
  const pedido = mao.pedido as Pedido;
  if (resposta === 'aceito') {
    return { ...mao, valor: pedido.valor, podeAumentar: duplaDe(lugar), pedido: null, vez: pedido.voltaPara };
  }
  if (resposta === 'corro') {
    return {
      ...mao,
      pedido: null,
      fim: { vencedor: pedido.dupla, tentos: valorAoCorrer(pedido.valor, variante), motivo: 'correu' },
    };
  }
  throw new JogadaInvalida('Resposta inválida.');
}

/**
 * Mão de onze: qualquer um da dupla com 11 decide (a primeira decisão vale). Jogar: a mão vale 3,
 * sem pedidos. Correr: os adversários levam 1 e a mão acaba (dá de novo).
 */
export function decidirOnze(mao: Mao, lugar: number, jogarAMao: boolean): Mao {
  if (!lugarValido(lugar)) throw new JogadaInvalida('Lugar inválido.');
  if (mao.decisaoOnze === null) throw new JogadaInvalida('Não há mão de onze para decidir.');
  const dupla = duplaDe(lugar);
  if (dupla !== mao.decisaoOnze) throw new JogadaInvalida('Quem decide é a dupla que tem 11.');
  if (jogarAMao) return { ...mao, decisaoOnze: null, valor: VALE_NA_ONZE };
  return { ...mao, decisaoOnze: null, fim: { vencedor: outraDupla(dupla), tentos: CORRER_DA_ONZE, motivo: 'correu' } };
}

/** Quantas cartas cada lugar ainda tem na mão. */
export function restantes(mao: Mao): number[] {
  return mao.maos.map((cartas) => cartas.filter((c) => c !== null).length);
}
