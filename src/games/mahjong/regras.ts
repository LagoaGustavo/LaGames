/**
 * Regras da partida de Mahjong (docs/fase-8-mahjong.md), puras, no formato RegrasOnline: rodam em
 * criarPartidaLocal, no celular.
 *
 * - Pegar uma peça livre a leva para o ESPAÇO, de ESPACOS lugares. Se a igual já está lá, as duas saem.
 * - Ninguém fica preso: a peça do espaço volta para a mesa quando a pessoa quiser, e Embaralhar está sempre à mão.
 *   Com cada desenho só 2 vezes, a ordem de saída da mesa nova continua valendo para o que restou.
 * - A partida é uma lista de TRECHOS: a mesa nova e, a cada Embaralhar, mais uma. Desfazer tira a última jogada
 *   ou, sem jogada, o último trecho. Nada além disso é guardado: a mesa de agora sai da conta (`mesaDe`).
 * - Recomeçar guarda a partida inteira em `recomeco`, até a primeira jogada.
 * - Relógio e sorteio vêm de fora. Mexer na mesa com o relógio parado o liga: um "continuar" que se perdeu não
 *   pode deixar a partida sem contar o tempo.
 * - O save guarda DUAS partidas (livre e do dia) e só um relógio corre.
 */
import { AcaoInvalida, definirRegras, type Contexto } from '../../core/sala/contrato';
import { DESENHOS } from './desenhos';
import { mulberry32 } from './motor/aleatorio';
import { ehData } from './motor/desafio';
import { formacaoPorId } from './motor/formacoes';
import { livre, livres, mesaCheia, pares, type Formacao, type Resta } from './motor/geometria';
import { ALGORITMO, NIVEIS, type Nivel } from './motor/niveis';
import { rearranjar, rumoAoPar, temSaida } from './motor/saida';
import { diaEMes, medida } from './textos';

/** Quantas peças cabem no espaço. */
export const ESPACOS = 4;
/** O formato do estado e do save. O 1 guardava as jogadas em pares: `atualizar` o converte. */
const VERSAO = 2;

/* ------------------------------------------------------------------ Tipos */

export type Origem = 'livre' | 'diario';

/** Uma mesa pronta para virar partida: o que sai da fábrica. */
export interface MesaPronta {
  formacao: string;
  nivel: Nivel;
  semente: number;
  algoritmo: number;
  /** O desenho de cada lugar. */
  faces: readonly number[];
  /** Só no desafio do dia. */
  data?: string;
}

/** O que se jogou entre uma arrumação da mesa e a próxima. */
export interface Trecho {
  /** O desenho de cada lugar; -1 onde já não havia peça. */
  faces: readonly number[];
  /** Os lugares com peça ANTES das jogadas do trecho: '1' tem, '0' não. O espaço começa vazio. */
  resta: string;
  /** i: pegou a peça do lugar i. ~i, que é negativo: devolveu a do lugar i. */
  jogadas: readonly number[];
}

export interface EstadoDoMahjong {
  v: typeof VERSAO;
  id: string;
  origem: Origem;
  /** 'AAAA-MM-DD' no desafio do dia; null no jogo livre. */
  data: string | null;
  formacao: string;
  nivel: Nivel;
  semente: number;
  algoritmo: number;
  /** O primeiro é a mesa nova; o último é o que está em jogo. */
  trechos: readonly Trecho[];
  /** A partida que Recomeçar deixou para trás. A primeira jogada a esquece; o Desfazer a traz de volta. */
  recomeco: { trechos: readonly Trecho[]; dicas: number; rearranjos: number; tempo: number } | null;
  /** `desde` null = parado. */
  tempo: { acumulado: number; desde: number | null };
  dicas: number;
  /** Desfazer um rearranjo não o desconta. */
  rearranjos: number;
  /** Esta mesa já teve dica ou rearranjo, mesmo antes de recomeçar: não vale melhor tempo. */
  ajudada: boolean;
  fim: { em: number; tempo: number } | null;
}

export type AcaoDoMahjong =
  | { tipo: 'pegar'; i: number }
  | { tipo: 'devolver'; i: number }
  | { tipo: 'rearranjar'; semente: number }
  | { tipo: 'desfazer' | 'recomecar' | 'dica' | 'pausar' | 'continuar' };

/* ------------------------------------------------------------------ Consultas */

export interface MesaDeAgora {
  formacao: Formacao;
  /** O desenho de cada lugar. Vale também para as peças do espaço. */
  faces: readonly number[];
  /** Já sem as peças do espaço. */
  resta: Resta;
  /** Os lugares das peças guardadas, na ordem em que entraram. Nunca há duas iguais. */
  espaco: readonly number[];
}

const lerResta = (texto: string): Resta => Uint8Array.from(texto, Number);
const escreverResta = (resta: Resta): string => resta.join('');

/** Faz a jogada, já conferida, mexendo em `resta` e `espaco`. Devolve o desenho do par formado, ou -1. */
function jogar(faces: readonly number[], resta: Resta, espaco: number[], jogada: number): number {
  if (jogada < 0) {
    resta[~jogada] = 1;
    espaco.splice(espaco.indexOf(~jogada), 1);
    return -1;
  }
  resta[jogada] = 0;
  const igual = espaco.findIndex((g) => faces[g] === faces[jogada]);
  if (igual < 0) {
    espaco.push(jogada);
    return -1;
  }
  espaco.splice(igual, 1);
  return faces[jogada];
}

/** Como a mesa e o espaço ficaram depois do trecho, e o desenho de cada par que saiu nele. */
function depoisDe({ faces, resta: texto, jogadas }: Trecho) {
  const resta = lerResta(texto);
  const espaco: number[] = [];
  const sairam = jogadas.map((j) => jogar(faces, resta, espaco, j)).filter((d) => d >= 0);
  return { resta, espaco, sairam };
}

const ultimoDe = (trechos: readonly Trecho[]): Trecho => trechos[trechos.length - 1];

export function mesaDe(e: EstadoDoMahjong): MesaDeAgora {
  const trecho = ultimoDe(e.trechos);
  const { resta, espaco } = depoisDe(trecho);
  return { formacao: formacaoPorId(e.formacao)!, faces: trecho.faces, resta, espaco };
}

/** Quantos pares faltam tirar, contando as peças do espaço. */
export function paresQueFaltam(e: EstadoDoMahjong): number {
  const { resta, espaco } = depoisDe(ultimoDe(e.trechos));
  return (resta.reduce((a, b) => a + b, 0) + espaco.length) / 2;
}

/** O desenho de cada par já tirado, na ordem, contando todos os trechos: os carimbos do folheto. */
export function carimbosDe(e: EstadoDoMahjong): number[] {
  return e.trechos.flatMap((t) => depoisDe(t).sairam);
}

const jogou = (trechos: readonly Trecho[]) => trechos.length > 1 || trechos[0].jogadas.length > 0;

/** Há o que o Desfazer traga de volta? */
export const podeDesfazer = (e: EstadoDoMahjong) => jogou(e.trechos) || e.recomeco !== null;

/** 'par': sai com a igual do espaço. 'guarda': sobe para o espaço. 'cheio': não há lugar. 'presa': não está livre. */
export type Toque = 'par' | 'guarda' | 'cheio' | 'presa';

/** O que acontece ao tocar na peça do lugar `i` da mesa. */
export function oQueFaz({ formacao, faces, resta, espaco }: MesaDeAgora, i: number): Toque {
  if (!livre(formacao, resta, i)) return 'presa';
  if (espaco.some((g) => faces[g] === faces[i])) return 'par';
  return espaco.length < ESPACOS ? 'guarda' : 'cheio';
}

/* ------------------------------------------------------------------ Dica */

export interface DicaDoMahjong {
  /** De 0 a 2 lugares para pegar. */
  mesa: readonly number[];
  /** O lugar da peça guardada que forma o par ou, com `mesa` vazia, da que convém devolver. -1: nenhuma. */
  espaco: number;
}

/** As peças da mesa e também as do espaço, como se todas tivessem sido devolvidas. */
function comAsGuardadas({ resta, espaco }: MesaDeAgora): Resta {
  const todas = Uint8Array.from(resta);
  for (const i of espaco) todas[i] = 1;
  return todas;
}

/** Os pares que dá para tirar agora: primeiro os que esvaziam o espaço, depois os que só estão na mesa. */
function paresDeAgora({ formacao, faces, resta, espaco }: MesaDeAgora): DicaDoMahjong[] {
  const soltas = livres(formacao, resta);
  const comOEspaco = espaco.flatMap((g) => soltas.filter((i) => faces[i] === faces[g]).map((i) => ({ mesa: [i], espaco: g })));
  if (espaco.length === ESPACOS) return comOEspaco;
  const naMesa = pares(formacao, resta, faces).filter(([a]) => !espaco.some((g) => faces[g] === faces[a]));
  return [...comOEspaco, ...naMesa.map((par) => ({ mesa: par, espaco: -1 }))];
}

/**
 * O que a dica mostra: um par ou, se nenhum dá agora, a peça que abre caminho para ele. Quem segue as dicas de uma
 * mesa com saída sempre a limpa. null: só embaralhar ajuda, o que só pode acontecer em mesa com desenho repetido 4 vezes.
 */
export function dicaDe(e: EstadoDoMahjong): DicaDoMahjong | null {
  if (e.fim) return null;
  const mesa = mesaDe(e);
  const { formacao, faces, resta, espaco } = mesa;
  const todas = comAsGuardadas(mesa);
  const candidatos = paresDeAgora(mesa);
  const { tem, ordem } = temSaida(formacao, faces, todas);
  if (!tem) {
    if (candidatos.length) return candidatos[0];
    const jogada = rumoAoPar(formacao, faces, resta, espaco, ESPACOS);
    if (jogada === null) return null;
    return jogada < 0 ? { mesa: [], espaco: ~jogada } : { mesa: [jogada], espaco: -1 };
  }

  const mantemSaida = (d: DicaDoMahjong) => {
    const [a, b = d.espaco] = d.mesa;
    if (ordem.some((par) => par.includes(a) && par.includes(b))) return true;
    const depois = Uint8Array.from(todas);
    depois[a] = depois[b] = 0;
    return temSaida(formacao, faces, depois).tem === true;
  };
  const bom = candidatos.find(mantemSaida);
  if (bom) return bom;
  // O primeiro par da ordem está na mesa, livre, e falta lugar para ele. Uma igual a ele no espaço atrapalha o par
  // (só com desenho repetido 4 vezes); senão, volta a peça que mais demoraria a sair.
  const quando = (i: number) => ordem.findIndex((par) => par.includes(i));
  const igual = espaco.find((i) => faces[i] === faces[ordem[0][0]]);
  return { mesa: [], espaco: igual ?? espaco.reduce((a, b) => (quando(b) > quando(a) ? b : a)) };
}

/* ------------------------------------------------------------------ Tempo */

/** Tempo entre os dois instantes; relógio que voltou, ou que veio estragado do save, vale zero. */
function passado(desde: number, agora: number): number {
  return agora > desde ? agora - desde : 0;
}

/** Tempo de jogo (ms) no instante `agora`. */
export function tempoDe(e: EstadoDoMahjong, agora: number): number {
  const { acumulado, desde } = e.tempo;
  return desde === null ? acumulado : acumulado + passado(desde, agora);
}

/** 3:07, 1:02:07. */
export function formatarTempo(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor(total / 60) % 60;
  const dois = (v: number) => String(v).padStart(2, '0');
  const fim = dois(total % 60);
  return horas ? `${horas}:${dois(minutos)}:${fim}` : `${minutos}:${fim}`;
}

/* ------------------------------------------------------------------ O que é uma mesa válida */

const inteiro = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

/** Quantas peças de cada desenho há na mesa. */
function contarDesenhos(faces: readonly number[], resta: Resta): Map<number, number> {
  const quantas = new Map<number, number>();
  resta.forEach((tem, i) => {
    if (tem) quantas.set(faces[i], (quantas.get(faces[i]) ?? 0) + 1);
  });
  return quantas;
}

/** Um desenho em cada lugar com peça, -1 nos vazios, e cada desenho com 2 ou 4 peças. */
function facesValidas(faces: unknown, resta: Resta): faces is number[] {
  if (!Array.isArray(faces) || faces.length !== resta.length) return false;
  if (!faces.every((d, i) => (resta[i] ? inteiro(d, 0, DESENHOS.length - 1) : d === -1))) return false;
  return [...contarDesenhos(faces, resta).values()].every((q) => q === 2 || q === 4);
}

/* ------------------------------------------------------------------ Partida nova */

/** Uma partida nova, com o relógio correndo desde `agora`. Lança Error se a mesa não servir. */
export function novaPartida(m: MesaPronta, origem: Origem, agora: number): EstadoDoMahjong {
  const f = formacaoPorId(m.formacao);
  if (!f || !facesValidas(m.faces, mesaCheia(f))) throw new Error('Mesa inválida.');
  if (origem === 'diario' && !ehData(m.data)) throw new Error('O desafio do dia precisa da data.');
  const data = origem === 'diario' ? (m.data as string) : null;
  return {
    ...estadoVazio(),
    id: data ? `d:${data}` : `l:${m.semente}:${agora}`,
    origem,
    data,
    formacao: m.formacao,
    nivel: m.nivel,
    semente: m.semente,
    algoritmo: m.algoritmo,
    trechos: [{ faces: m.faces, resta: escreverResta(mesaCheia(f)), jogadas: [] }],
    tempo: { acumulado: 0, desde: agora },
  };
}

/** Estado vazio do contrato: nunca é jogado (toda ação é recusada). */
function estadoVazio(): EstadoDoMahjong {
  return {
    v: VERSAO,
    id: '',
    origem: 'livre',
    data: null,
    formacao: '',
    nivel: 'facil',
    semente: 0,
    algoritmo: ALGORITMO,
    trechos: [],
    recomeco: null,
    tempo: { acumulado: 0, desde: null },
    dicas: 0,
    rearranjos: 0,
    ajudada: false,
    fim: null,
  };
}

/* ------------------------------------------------------------------ Jogadas */

type Tempo = EstadoDoMahjong['tempo'];

const parar = (tempo: Tempo, agora: number): Tempo =>
  tempo.desde === null ? tempo : { acumulado: tempo.acumulado + passado(tempo.desde, agora), desde: null };
/**
 * Liga o relógio ou, se já corria, guarda o que ele contou até aqui: se o do aparelho voltar no meio da partida, só
 * se perde o tempo desde a última ação, e não sai um melhor tempo de mentira.
 */
const marcar = (tempo: Tempo, agora: number): Tempo => ({ ...parar(tempo, agora), desde: agora });

function comJogadas(trechos: readonly Trecho[], jogadas: Trecho['jogadas']): Trecho[] {
  return [...trechos.slice(0, -1), { ...ultimoDe(trechos), jogadas }];
}

function comMais(e: EstadoDoMahjong, jogada: number, agora: number): EstadoDoMahjong {
  const trechos = comJogadas(e.trechos, [...ultimoDe(e.trechos).jogadas, jogada]);
  return { ...e, trechos, recomeco: null, tempo: marcar(e.tempo, agora) };
}

function pegar(e: EstadoDoMahjong, i: number, agora: number): EstadoDoMahjong {
  const toque = oQueFaz(mesaDe(e), i);
  if (toque === 'presa') throw new AcaoInvalida('Essa peça está presa.');
  if (toque === 'cheio') throw new AcaoInvalida('O espaço está cheio.');
  const depois = comMais(e, i, agora);
  if (paresQueFaltam(depois)) return depois;
  const tempo = parar(depois.tempo, agora);
  return { ...depois, tempo, fim: { em: agora, tempo: tempo.acumulado } };
}

/** Sempre pode, em qualquer ordem, mesmo que as peças de baixo já tenham saído. */
function devolver(e: EstadoDoMahjong, i: number, agora: number): EstadoDoMahjong {
  if (!mesaDe(e).espaco.includes(i)) throw new AcaoInvalida('Essa peça não está no espaço.');
  return comMais(e, ~i, agora);
}

function desfazer(e: EstadoDoMahjong, agora: number): EstadoDoMahjong {
  if (!podeDesfazer(e)) throw new AcaoInvalida('Nada para desfazer.');
  const { trechos, recomeco } = e;
  const { jogadas } = ultimoDe(trechos);
  const tempo = marcar(e.tempo, agora);
  if (jogadas.length) return { ...e, tempo, trechos: comJogadas(trechos, jogadas.slice(0, -1)) };
  if (trechos.length > 1) return { ...e, tempo, trechos: trechos.slice(0, -1) };
  // Volta a partida de antes do Recomeçar. O que se gastou no meio soma: olhar a mesa também é jogar.
  const antes = recomeco!;
  return {
    ...e,
    trechos: antes.trechos,
    recomeco: null,
    tempo: { ...tempo, acumulado: tempo.acumulado + antes.tempo },
    dicas: e.dicas + antes.dicas,
    rearranjos: e.rearranjos + antes.rearranjos,
  };
}

/** Embaralhar: as do espaço voltam, e tudo o que falta tirar é arrumado de novo, com saída garantida. */
function rearranjarAMesa(e: EstadoDoMahjong, semente: number, agora: number): EstadoDoMahjong {
  const mesa = mesaDe(e);
  const nova = rearranjar(mesa.formacao, mesa.faces, comAsGuardadas(mesa), mulberry32(semente));
  return {
    ...e,
    trechos: [...e.trechos, { faces: nova.faces, resta: escreverResta(nova.resta), jogadas: [] }],
    recomeco: null,
    tempo: marcar(e.tempo, agora),
    rearranjos: e.rearranjos + 1,
    ajudada: true,
  };
}

/** A mesma mesa, do começo e sem perguntar. Sem nada jogado, fica como está: não apaga o que já se guardou. */
function recomecar(e: EstadoDoMahjong, agora: number): EstadoDoMahjong {
  const { trechos, dicas, rearranjos } = e;
  if (!jogou(trechos)) return e;
  return {
    ...e,
    trechos: [{ ...trechos[0], jogadas: [] }],
    recomeco: { trechos, dicas, rearranjos, tempo: tempoDe(e, agora) },
    tempo: { acumulado: 0, desde: agora },
    dicas: 0,
    rearranjos: 0,
  };
}

function aplicar(e: EstadoDoMahjong, acao: AcaoDoMahjong, { agora }: Pick<Contexto, 'agora'>): EstadoDoMahjong {
  if (!e.id) throw new AcaoInvalida('Nenhuma partida aberta.');
  // Já parado (inclusive depois do fim) não é erro: a tela pausa ao sair sem perguntar.
  if (acao.tipo === 'pausar') return pausada(e, agora);
  if (e.fim) throw new AcaoInvalida('A partida acabou.');
  switch (acao.tipo) {
    case 'pegar':
      return pegar(e, acao.i, agora);
    case 'devolver':
      return devolver(e, acao.i, agora);
    case 'desfazer':
      return desfazer(e, agora);
    case 'rearranjar':
      return rearranjarAMesa(e, acao.semente, agora);
    case 'recomecar':
      return recomecar(e, agora);
    case 'continuar':
      return e.tempo.desde === null ? { ...e, tempo: marcar(e.tempo, agora) } : e;
    case 'dica':
      return { ...e, dicas: e.dicas + 1, ajudada: true };
  }
}

/* ------------------------------------------------------------------ Ações vindas da tela */

const SEM_DADOS = ['desfazer', 'recomecar', 'dica', 'pausar', 'continuar'] as const;
const MAIOR_SEMENTE = 0xffffffff;
/** Maior que qualquer formação: o resto da conferência é na mesa. */
const MUITAS_PECAS = 999;

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function lerAcao(entrada: unknown): AcaoDoMahjong {
  if (!ehObjeto(entrada)) throw new AcaoInvalida('Ação inválida.');
  switch (entrada.tipo) {
    case 'pegar':
    case 'devolver':
      if (!inteiro(entrada.i, 0, MUITAS_PECAS)) throw new AcaoInvalida('Peça inválida.');
      return { tipo: entrada.tipo, i: entrada.i };
    case 'rearranjar':
      if (!inteiro(entrada.semente, 0, MAIOR_SEMENTE)) throw new AcaoInvalida('Semente inválida.');
      return { tipo: 'rearranjar', semente: entrada.semente };
  }
  const simples = SEM_DADOS.find((tipo) => tipo === entrada.tipo);
  if (!simples) throw new AcaoInvalida('Ação inválida.');
  return { tipo: simples };
}

export const regrasDoMahjong = definirRegras<EstadoDoMahjong, AcaoDoMahjong, EstadoDoMahjong>({
  inicial: estadoVazio,
  lerAcao,
  aplicar,
  // Sem segredo entre jogadores: a visão é o próprio estado.
  visao: (estado) => estado,
});

/* ------------------------------------------------------------------ Save */

export interface SaveDoMahjong {
  v: typeof VERSAO;
  /** A última jogada: o "Continuar" e o resumo do catálogo. */
  ativa: Origem;
  livre?: EstadoDoMahjong;
  diario?: EstadoDoMahjong;
}

const ORIGENS: readonly Origem[] = ['livre', 'diario'];
const outraOrigem = (origem: Origem): Origem => (origem === 'livre' ? 'diario' : 'livre');

/** O maior instante que uma data aceita. Também limita os tempos. */
const MAIOR_INSTANTE = 8.64e15;
const ehInstante = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= MAIOR_INSTANTE;
const ehContagem = (x: unknown): x is number => inteiro(x, 0, 1e9);

/**
 * O teto da conta de saída ao ler o save. A de uma mesa de verdade gasta menos que isso; passando dele fica o
 * "não sei", e a partida é aceita.
 */
const CONTAS_AO_LER = 2000;

/**
 * Refaz a partida inteira pela regra. Devolve a mesa em que ela parou, ou null se algo não bate. Cada trecho novo
 * tem os mesmos desenhos que sobraram do anterior, na mesa e no espaço.
 */
function refazer(f: Formacao, trechos: unknown): MesaDeAgora | null {
  if (!Array.isArray(trechos)) return null;
  let mesa: MesaDeAgora | null = null;
  for (const t of trechos as unknown[]) {
    if (!ehObjeto(t) || typeof t.resta !== 'string' || t.resta.length !== f.n || /[^01]/.test(t.resta) || !Array.isArray(t.jogadas)) return null;
    const resta = lerResta(t.resta);
    if (!facesValidas(t.faces, resta)) return null;
    if (!mesa) {
      if (resta.includes(0)) return null;
    } else {
      const sobraram = contarDesenhos(mesa.faces, comAsGuardadas(mesa));
      const vieram = contarDesenhos(t.faces, resta);
      if (sobraram.size !== vieram.size || [...sobraram].some(([d, q]) => vieram.get(d) !== q)) return null;
    }
    if (temSaida(f, t.faces, resta, CONTAS_AO_LER).tem === false) return null;
    const espaco: number[] = [];
    mesa = { formacao: f, faces: t.faces, resta, espaco };
    for (const j of t.jogadas as unknown[]) {
      if (!inteiro(j, -f.n, f.n - 1)) return null;
      const vale = j < 0 ? espaco.includes(~j) : ['par', 'guarda'].includes(oQueFaz(mesa, j));
      if (!vale) return null;
      jogar(t.faces, resta, espaco, j);
    }
  }
  return mesa;
}

const mesmasFaces = (a: Trecho, b: Trecho) => a.faces.every((d, i) => d === b.faces[i]);

/** O que Recomeçar guardou só existe com a mesa intacta, e é uma partida começada desta mesma mesa. */
function recomecoValido(f: Formacao, r: unknown, trechos: readonly Trecho[]): boolean {
  if (r === null) return true;
  if (jogou(trechos) || !ehObjeto(r) || !ehContagem(r.dicas) || !ehContagem(r.rearranjos) || !ehInstante(r.tempo)) return false;
  if (!refazer(f, r.trechos)?.resta.includes(1)) return false;
  const guardados = r.trechos as Trecho[];
  return jogou(guardados) && mesmasFaces(guardados[0], trechos[0]) && r.rearranjos >= guardados.length - 1;
}

/** Quem é a partida: a origem, a data e o id precisam concordar. */
function identidadeValida(e: Record<string, unknown>, origem: Origem): boolean {
  if (e.v !== VERSAO || e.origem !== origem) return false;
  if (origem === 'diario') return ehData(e.data) && e.id === `d:${e.data}`;
  return e.data === null && typeof e.id === 'string' && e.id.startsWith('l:') && e.id.length <= 60;
}

/**
 * Confere tudo o que poderia quebrar a tela ou prender a pessoa. Outro ALGORITMO não é problema: a mesa inteira
 * está no save. Mesa limpa não volta: o folheto dela já foi feito.
 */
function lerPartida(e: unknown, origem: Origem): EstadoDoMahjong | null {
  if (!ehObjeto(e) || !identidadeValida(e, origem)) return null;
  if (!NIVEIS.includes(e.nivel as Nivel) || !inteiro(e.semente, 0, MAIOR_SEMENTE) || !inteiro(e.algoritmo, 1, Number.MAX_SAFE_INTEGER)) return null;
  const f = typeof e.formacao === 'string' ? formacaoPorId(e.formacao) : null;
  if (!f || e.fim !== null || !refazer(f, e.trechos)?.resta.includes(1)) return null;
  const trechos = e.trechos as Trecho[];
  if (!recomecoValido(f, e.recomeco, trechos)) return null;

  const { tempo, dicas, rearranjos, ajudada } = e;
  if (!ehObjeto(tempo) || !ehInstante(tempo.acumulado) || !(tempo.desde === null || ehInstante(tempo.desde))) return null;
  if (!ehContagem(dicas) || !ehContagem(rearranjos) || rearranjos < trechos.length - 1 || typeof ajudada !== 'boolean') return null;
  const antes = e.recomeco as EstadoDoMahjong['recomeco'];
  if (!ajudada && (dicas || rearranjos || antes?.dicas || antes?.rearranjos)) return null;
  return e as unknown as EstadoDoMahjong;
}

/** Os trechos do formato 1: cada par [a, b] vira pegar a e pegar b. O que não estiver certo fica para a conferência recusar. */
function trechosDoV1(trechos: unknown): unknown {
  if (!Array.isArray(trechos)) return trechos;
  const ehPar = (j: unknown) => Array.isArray(j) && j.length === 2 && j.every((i) => inteiro(i, 0, MUITAS_PECAS));
  return trechos.map((t: unknown) => (ehObjeto(t) && Array.isArray(t.jogadas) ? { ...t, jogadas: t.jogadas.every(ehPar) ? t.jogadas.flat() : null } : t));
}

/** A partida guardada, no formato de agora. */
function atualizar(e: unknown, v: unknown): unknown {
  if (v !== 1 || !ehObjeto(e) || e.v !== 1) return e;
  const recomeco = ehObjeto(e.recomeco) ? { ...e.recomeco, trechos: trechosDoV1(e.recomeco.trechos) } : e.recomeco;
  return { ...e, v: VERSAO, trechos: trechosDoV1(e.trechos), recomeco };
}

/** Guardado por um app mais novo que este (uma aba aberta desde antes da atualização): não é para apagar nem gravar por cima. */
export const deVersaoNova = (dados: unknown, esta: number = VERSAO): boolean => ehObjeto(dados) && typeof dados.v === 'number' && dados.v > esta;

/** Lê o save e descarta só a partida estragada. Nunca lança erro. */
export function lerSave(dados: unknown): { save: SaveDoMahjong | null; descartou: boolean } {
  if (dados === null || dados === undefined || deVersaoNova(dados)) return { save: null, descartou: false };
  if (!ehObjeto(dados) || (dados.v !== 1 && dados.v !== VERSAO)) return { save: null, descartou: true };
  const save: SaveDoMahjong = { v: VERSAO, ativa: 'livre' };
  let descartou = false;
  for (const origem of ORIGENS) {
    if (dados[origem] === undefined) continue;
    const partida = lerPartida(atualizar(dados[origem], dados.v), origem);
    if (partida) save[origem] = partida;
    else descartou = true;
  }
  const preferida: Origem = dados.ativa === 'diario' ? 'diario' : 'livre';
  const ativa = save[preferida] ? preferida : outraOrigem(preferida);
  return { save: save[ativa] ? { ...save, ativa } : null, descartou };
}

function pausada(e: EstadoDoMahjong, agora: number): EstadoDoMahjong {
  return e.tempo.desde === null ? e : { ...e, tempo: parar(e.tempo, agora) };
}

/**
 * Outra aba gravou o save enquanto esta tem uma partida aberta. `segue`: é a mesma, na mesma jogada (o relógio não
 * conta). `mudou`: jogaram nela do outro lado, e vale o que foi guardado. `saiu`: lá ela acabou ou foi trocada.
 */
export function compararComFora(deFora: SaveDoMahjong | null, minha: EstadoDoMahjong): 'segue' | 'mudou' | 'saiu' {
  const la = deFora?.[minha.origem];
  if (la?.id !== minha.id) return 'saiu';
  const semRelogio = (e: EstadoDoMahjong) => JSON.stringify([e.trechos, e.recomeco, e.dicas, e.rearranjos]);
  return semRelogio(la) === semRelogio(minha) ? 'segue' : 'mudou';
}

/** Guarda a partida no seu espaço e a torna a ativa. Só um relógio corre: a outra é pausada. */
export function guardarPartida(s: SaveDoMahjong | null, e: EstadoDoMahjong, agora: number): SaveDoMahjong {
  const novo: SaveDoMahjong = { v: VERSAO, ativa: e.origem, [e.origem]: e };
  const outra = outraOrigem(e.origem);
  const guardada = s?.[outra];
  if (guardada) novo[outra] = pausada(guardada, agora);
  return novo;
}

/**
 * Tira a partida que acabou; null: não sobrou nenhuma, apague o save. Se no lugar dela já há outra (começada em
 * outra aba), essa fica.
 */
export function tirarPartida(s: SaveDoMahjong, e: EstadoDoMahjong): SaveDoMahjong | null {
  if (s[e.origem]?.id !== e.id) return s;
  const outra = outraOrigem(e.origem);
  const resto = s[outra];
  return resto ? { v: VERSAO, ativa: outra, [outra]: resto } : null;
}

/**
 * O que fazer antes de começar outra mesa: o desafio que já está guardado se retoma, e uma partida pela metade no
 * mesmo espaço só sai com a permissão da pessoa. Sem nada jogado não há o que perder.
 */
export function antesDeComecar(s: SaveDoMahjong | null, data: string | null): 'comecar' | 'retomar' | 'perguntar' {
  const guardada = s?.[data === null ? 'livre' : 'diario'];
  if (!guardada) return 'comecar';
  if (data !== null && guardada.data === data) return 'retomar';
  return podeDesfazer(guardada) ? 'perguntar' : 'comecar';
}

/**
 * Ao reabrir o app: o relógio que estava correndo para no instante do último save. O tempo entre o
 * save e o fechamento se perde, a favor de quem joga.
 */
export function pausarAoAbrir(s: SaveDoMahjong, salvoEm: number): SaveDoMahjong {
  const novo: SaveDoMahjong = { ...s };
  for (const origem of ORIGENS) {
    const partida = s[origem];
    if (partida) novo[origem] = pausada(partida, salvoEm);
  }
  return novo;
}

/** A linha do catálogo. A do desafio diz a data: o save pode ser aberto em outro dia. */
export function resumoDoSave(s: SaveDoMahjong): string {
  const partida = s[s.ativa]!;
  return `Mahjong · ${partida.data ? `Desafio de ${diaEMes(partida.data)}` : medida(mesaDe(partida).formacao.n / 2)}`;
}
