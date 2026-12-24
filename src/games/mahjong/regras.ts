/**
 * Regras da partida de Mahjong (docs/fase-8-mahjong.md, seção 3), puras, no formato RegrasOnline:
 * rodam em criarPartidaLocal, no celular.
 *
 * - A partida é uma lista de TRECHOS: a mesa nova e, a cada Rearranjar, mais uma. Desfazer tira a última jogada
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
import { livre, mesaCheia, pares, type Formacao, type Par, type Resta } from './motor/geometria';
import { ALGORITMO, NIVEIS, type Nivel } from './motor/niveis';
import { ateOndeDava, rearranjar, temSaida, type Saida } from './motor/saida';
import { diaEMes, medida } from './textos';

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
  /** Os lugares com peça ANTES das jogadas do trecho: '1' tem, '0' não. */
  resta: string;
  jogadas: readonly Readonly<Par>[];
}

export interface EstadoDoMahjong {
  v: 1;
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
  | { tipo: 'tirar'; a: number; b: number }
  /** `quantas` conta só dentro do último trecho, que sempre começa com saída. */
  | { tipo: 'desfazer'; quantas?: number }
  /** Só com a mesa travada. */
  | { tipo: 'rearranjar'; semente: number }
  | { tipo: 'recomecar' | 'dica' | 'pausar' | 'continuar' };

/* ------------------------------------------------------------------ Consultas */

export interface MesaDeAgora {
  formacao: Formacao;
  faces: readonly number[];
  resta: Resta;
}

const lerResta = (texto: string): Resta => Uint8Array.from(texto, Number);
const escreverResta = (resta: Resta): string => resta.join('');

function depoisDe({ resta, jogadas }: Trecho): Resta {
  const r = lerResta(resta);
  for (const [a, b] of jogadas) r[a] = r[b] = 0;
  return r;
}

const ultimoDe = (trechos: readonly Trecho[]): Trecho => trechos[trechos.length - 1];

export function mesaDe(e: EstadoDoMahjong): MesaDeAgora {
  const trecho = ultimoDe(e.trechos);
  return { formacao: formacaoPorId(e.formacao)!, faces: trecho.faces, resta: depoisDe(trecho) };
}

/** Quantos pares faltam tirar. */
export function paresQueFaltam(e: EstadoDoMahjong): number {
  return depoisDe(ultimoDe(e.trechos)).reduce((a, b) => a + b, 0) / 2;
}

/** O desenho de cada par já tirado, na ordem, contando todos os trechos: os carimbos do folheto. */
export function carimbosDe(e: EstadoDoMahjong): number[] {
  return e.trechos.flatMap(({ faces, jogadas }) => jogadas.map(([a]) => faces[a]));
}

const jogou = (trechos: readonly Trecho[]) => trechos.length > 1 || trechos[0].jogadas.length > 0;

/** Há o que o Desfazer traga de volta? */
export const podeDesfazer = (e: EstadoDoMahjong) => jogou(e.trechos) || e.recomeco !== null;

export interface SituacaoDaSaida extends Saida {
  /** Quantas jogadas voltar para ter saída de novo. 0 se há saída, e também quando não se sabe: aí não há aviso. */
  voltar: number;
  /** Nenhum par livre, com peça na mesa. */
  travou: boolean;
}

/** A conta é cara para o celular: a tela a pede depois de a peça começar a sair, não antes. */
export function saidaDe(e: EstadoDoMahjong): SituacaoDaSaida {
  const { formacao, faces, resta } = mesaDe(e);
  const { tem, ordem } = temSaida(formacao, faces, resta);
  if (tem !== false) return { tem, ordem, voltar: 0, travou: false };
  const { resta: inicio, jogadas } = ultimoDe(e.trechos);
  const voltar = jogadas.length - ateOndeDava(formacao, faces, lerResta(inicio), jogadas);
  return { tem, ordem, voltar, travou: !pares(formacao, resta, faces).length };
}

/**
 * O par que a dica mostra. null: a saída já fechou, e a ajuda é voltar jogadas. Sem saber se há saída, vale um par
 * livre qualquer. Se a peça escolhida tem um par bom, a dica fica com ela.
 */
export function parDaDica(e: EstadoDoMahjong, { tem, ordem }: Saida, escolhida = -1): Readonly<Par> | null {
  if (tem === false) return null;
  const { formacao, faces, resta } = mesaDe(e);
  // Com a ordem da saída, qualquer par dela que já esteja livre serve: tirar peça só solta as outras.
  const bons = tem ? ordem.filter((par) => par.every((i) => livre(formacao, resta, i))) : pares(formacao, resta, faces);
  return bons.find((par) => par.includes(escolhida)) ?? bons[0] ?? null;
}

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

function podeTirar({ formacao, faces, resta }: MesaDeAgora, a: number, b: number): boolean {
  return a !== b && livre(formacao, resta, a) && livre(formacao, resta, b) && faces[a] === faces[b];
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
    v: 1,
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

function tirar(e: EstadoDoMahjong, a: number, b: number, agora: number): EstadoDoMahjong {
  if (!podeTirar(mesaDe(e), a, b)) throw new AcaoInvalida('Esse par não dá.');
  const trechos = comJogadas(e.trechos, [...ultimoDe(e.trechos).jogadas, [a, b]]);
  const depois: EstadoDoMahjong = { ...e, trechos, recomeco: null, tempo: marcar(e.tempo, agora) };
  if (paresQueFaltam(depois)) return depois;
  const tempo = parar(depois.tempo, agora);
  return { ...depois, tempo, fim: { em: agora, tempo: tempo.acumulado } };
}

function desfazer(e: EstadoDoMahjong, quantas: number, agora: number): EstadoDoMahjong {
  const { trechos, recomeco } = e;
  const { jogadas } = ultimoDe(trechos);
  const tempo = marcar(e.tempo, agora);
  if (quantas <= jogadas.length) return { ...e, tempo, trechos: comJogadas(trechos, jogadas.slice(0, jogadas.length - quantas)) };
  if (quantas > 1 || !podeDesfazer(e)) throw new AcaoInvalida('Nada para desfazer.');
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

function rearranjarAMesa(e: EstadoDoMahjong, semente: number, agora: number): EstadoDoMahjong {
  const { formacao, faces, resta } = mesaDe(e);
  if (pares(formacao, resta, faces).length) throw new AcaoInvalida('Ainda há par livre.');
  const nova = rearranjar(formacao, faces, resta, mulberry32(semente));
  return {
    ...e,
    trechos: [...e.trechos, { faces: nova.faces, resta: escreverResta(nova.resta), jogadas: [] }],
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
    case 'tirar':
      return tirar(e, acao.a, acao.b, agora);
    case 'desfazer':
      return desfazer(e, acao.quantas ?? 1, agora);
    case 'rearranjar':
      return rearranjarAMesa(e, acao.semente, agora);
    case 'recomecar':
      return recomecar(e, agora);
    case 'continuar':
      return e.tempo.desde === null ? { ...e, tempo: marcar(e.tempo, agora) } : e;
    case 'dica': {
      // A tela só manda quando mostrou um par; sem par livre não há o que mostrar.
      const { formacao, faces, resta } = mesaDe(e);
      if (!pares(formacao, resta, faces).length) throw new AcaoInvalida('Nenhum par livre.');
      return { ...e, dicas: e.dicas + 1, ajudada: true };
    }
  }
}

/* ------------------------------------------------------------------ Ações vindas da tela */

const SEM_DADOS = ['recomecar', 'dica', 'pausar', 'continuar'] as const;
const MAIOR_SEMENTE = 0xffffffff;
/** Maior que qualquer formação: o resto da conferência é na mesa. */
const MUITAS_PECAS = 999;

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function lerAcao(entrada: unknown): AcaoDoMahjong {
  if (!ehObjeto(entrada)) throw new AcaoInvalida('Ação inválida.');
  switch (entrada.tipo) {
    case 'tirar':
      if (!inteiro(entrada.a, 0, MUITAS_PECAS) || !inteiro(entrada.b, 0, MUITAS_PECAS)) throw new AcaoInvalida('Par inválido.');
      return { tipo: 'tirar', a: entrada.a, b: entrada.b };
    case 'desfazer': {
      const quantas = entrada.quantas ?? 1;
      if (!inteiro(quantas, 1, MUITAS_PECAS)) throw new AcaoInvalida('Quantidade inválida.');
      return { tipo: 'desfazer', quantas };
    }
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
  v: 1;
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
 * só existe porque o anterior travou, e tem os mesmos desenhos que sobraram dele.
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
      if (pares(f, mesa.resta, mesa.faces).length) return null;
      const sobraram = contarDesenhos(mesa.faces, mesa.resta);
      const vieram = contarDesenhos(t.faces, resta);
      if (sobraram.size !== vieram.size || [...sobraram].some(([d, q]) => vieram.get(d) !== q)) return null;
    }
    if (temSaida(f, t.faces, resta, CONTAS_AO_LER).tem === false) return null;
    mesa = { formacao: f, faces: t.faces, resta };
    for (const j of t.jogadas as unknown[]) {
      if (!Array.isArray(j) || j.length !== 2 || !j.every(Number.isInteger) || !podeTirar(mesa, j[0], j[1])) return null;
      resta[j[0]] = resta[j[1]] = 0;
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
  if (e.v !== 1 || e.origem !== origem) return false;
  if (origem === 'diario') return ehData(e.data) && e.id === `d:${e.data}`;
  return e.data === null && typeof e.id === 'string' && e.id.startsWith('l:') && e.id.length <= 60;
}

/**
 * Confere tudo o que poderia quebrar a tela ou prender a pessoa. Outro ALGORITMO não é problema: a mesa inteira
 * está no save. Mesa limpa não volta: o folheto dela já foi feito. Mesa travada volta, e abre na folha Travou.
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

/** Guardado por um app mais novo que este (uma aba aberta desde antes da atualização): não é para apagar nem gravar por cima. */
export const deVersaoNova = (dados: unknown): boolean => ehObjeto(dados) && typeof dados.v === 'number' && dados.v > 1;

/** Lê o save e descarta só a partida estragada. Nunca lança erro. */
export function lerSave(dados: unknown): { save: SaveDoMahjong | null; descartou: boolean } {
  if (dados === null || dados === undefined || deVersaoNova(dados)) return { save: null, descartou: false };
  if (!ehObjeto(dados) || dados.v !== 1) return { save: null, descartou: true };
  const save: SaveDoMahjong = { v: 1, ativa: 'livre' };
  let descartou = false;
  for (const origem of ORIGENS) {
    if (dados[origem] === undefined) continue;
    const partida = lerPartida(dados[origem], origem);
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
  const novo: SaveDoMahjong = { v: 1, ativa: e.origem, [e.origem]: e };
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
  return resto ? { v: 1, ativa: outra, [outra]: resto } : null;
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
  return `Mahjong · ${partida.data ? `Desafio de ${diaEMes(partida.data)}` : medida(mesaDe(partida).formacao.n / 2, partida.nivel)}`;
}
