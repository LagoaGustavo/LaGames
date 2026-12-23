/**
 * Regras da partida de Connect (docs/fase-7-connect.md, seção 3), puras, no formato RegrasOnline:
 * rodam em criarPartidaLocal, no celular.
 *
 * - A tela manda o tabuleiro inteiro depois do gesto; as regras conferem tudo de novo.
 * - Cada passo do desfazer guarda só as cores que mudaram, com o antes e o depois.
 * - Relógio só pelo ctx.agora. Mexer no tabuleiro com o relógio parado o liga: um "continuar" que
 *   se perdeu não pode deixar a partida sem contar o tempo.
 * - O save guarda DUAS partidas (livre e do dia) e só um relógio corre.
 */
import { AcaoInvalida, definirRegras, type Contexto } from '../../core/sala/contrato';
import { pecasDe, situacao } from './gesto';
import { ehData } from './motor/desafio';
import { MAXIMO_DE_CORES, continuo, decodificar, faseDe, type Caminho, type Fase, type Tamanho } from './motor/geometria';
import { ALGORITMO, CRITERIOS, NIVEIS, type Nivel } from './motor/niveis';

/* ------------------------------------------------------------------ Tipos */

/** O desfazer guarda no máximo isto de passos (os mais antigos saem). */
export const TETO_DO_DESFAZER = 1000;
/** Quantas dicas a partida lembra (as mais recentes). */
export const DICAS_LEMBRADAS = 30;

export type Origem = 'livre' | 'diario';

/** Uma fase pronta para virar partida: o que sai da fábrica. */
export interface FasePronta {
  /** A solução em texto (`codificar`). */
  fase: string;
  n: Tamanho;
  nivel: Nivel;
  semente: number;
  algoritmo: number;
  /** Só no desafio do dia. */
  data?: string;
}

export type Troca = readonly [cor: number, antes: Caminho, depois: Caminho];

export interface DicaVista {
  chave: string;
  degrau: 1 | 2 | 3;
}

export interface EstadoDoConnect {
  v: 1;
  id: string;
  origem: Origem;
  /** 'AAAA-MM-DD' no desafio do dia; null no jogo livre. */
  data: string | null;
  n: Tamanho;
  nivel: Nivel;
  semente: number;
  algoritmo: number;
  fase: string;
  /** Um por cor, sempre a partir de uma peça; [] = nada. */
  caminhos: readonly Caminho[];
  desfazer: readonly (readonly Troca[])[];
  /** O próximo a refazer é o último da lista. */
  refazer: readonly (readonly Troca[])[];
  /** `desde` null = parado. */
  tempo: { acumulado: number; desde: number | null };
  /** Quantas dicas já contaram. Nunca diminui, mesmo quando `dicasVistas` esquece alguma. */
  dicas: number;
  dicasVistas: readonly DicaVista[];
  fim: { em: number; tempo: number } | null;
}

export type AcaoDoConnect =
  /** O tabuleiro inteiro depois do gesto: um gesto é um passo do desfazer. */
  | { tipo: 'riscar'; caminhos: readonly Caminho[] }
  | { tipo: 'apagar'; cor: number }
  | { tipo: 'desfazer' | 'refazer' | 'recomecar' | 'pausar' | 'continuar' }
  /** Chave nova soma 1 em `dicas`; o degrau de uma chave nunca diminui. */
  | { tipo: 'dica'; chave: string; degrau: 1 | 2 | 3 };

/* ------------------------------------------------------------------ Consultas */

interface FaseAberta {
  texto: string;
  fase: Fase;
  solucao: readonly Caminho[];
}

const SEM_FASE: FaseAberta = { texto: '', fase: { n: 5, pares: [] }, solucao: [] };

/** A última fase lida: cada ação e cada desenho da tela perguntam pela mesma. */
let aberta = SEM_FASE;

function abrirFase(texto: string): FaseAberta {
  if (aberta.texto === texto) return aberta;
  const lida = decodificar(texto);
  if (!lida) return SEM_FASE;
  aberta = { texto, fase: faseDe(lida.n, lida.solucao), solucao: lida.solucao };
  return aberta;
}

export function solucaoDe(e: EstadoDoConnect): readonly Caminho[] {
  return abrirFase(e.fase).solucao;
}

/** O tabuleiro da partida: o tamanho e as peças. Enquanto a fase não muda, é o mesmo objeto. */
export function faseDoEstado(e: EstadoDoConnect): Fase {
  return abrirFase(e.fase).fase;
}

/** Tempo entre os dois instantes; relógio que voltou, ou que veio estragado do save, vale zero. */
function passado(desde: number, agora: number): number {
  return agora > desde ? agora - desde : 0;
}

/** Tempo de jogo (ms) no instante `agora`. */
export function tempoDe(e: EstadoDoConnect, agora: number): number {
  const { acumulado, desde } = e.tempo;
  return desde === null ? acumulado : acumulado + passado(desde, agora);
}

/** Até que degrau a pessoa já viu esta dica (0: nunca viu). */
export function degrauVisto(e: EstadoDoConnect, chave: string): 0 | 1 | 2 | 3 {
  return e.dicasVistas.find((d) => d.chave === chave)?.degrau ?? 0;
}

/**
 * A chave com que esta dica conta. Quem seguiu só parte de um trecho e pede de novo recebe o resto
 * dele: é o mesmo raciocínio, então vale a chave (e o degrau) que já viu.
 */
export function chaveDaDica(e: EstadoDoConnect, chave: string): string {
  const separar = (c: string) => {
    const onde = c.lastIndexOf(':') + 1;
    return [c.slice(0, onde), `.${c.slice(onde)}.`];
  };
  const [tipo, trecho] = separar(chave);
  const mesma = e.dicasVistas.find((d) => {
    const [outroTipo, inteiro] = separar(d.chave);
    return outroTipo === tipo && inteiro.includes(trecho);
  });
  return mesma?.chave ?? chave;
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

/** "7×7 · Médio". */
export function rotuloDaFase(n: number, nivel: Nivel): string {
  return `${n}×${n} · ${CRITERIOS[nivel].nome}`;
}

/* ------------------------------------------------------------------ Partida nova */

const inteiro = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

/** Uma partida nova, com o relógio correndo desde `agora`. Lança Error se a fase não servir. */
export function novaPartida(f: FasePronta, origem: Origem, agora: number): EstadoDoConnect {
  const lida = decodificar(f.fase);
  if (!lida || lida.n !== f.n) throw new Error('Fase inválida.');
  if (origem === 'diario' && !ehData(f.data)) throw new Error('O desafio do dia precisa da data.');
  const data = origem === 'diario' ? (f.data as string) : null;
  return {
    v: 1,
    id: data ? `d:${data}` : `l:${f.semente}:${agora}`,
    origem,
    data,
    n: f.n,
    nivel: f.nivel,
    semente: f.semente,
    algoritmo: f.algoritmo,
    fase: f.fase,
    caminhos: lida.solucao.map(() => []),
    desfazer: [],
    refazer: [],
    tempo: { acumulado: 0, desde: agora },
    dicas: 0,
    dicasVistas: [],
    fim: null,
  };
}

/** Estado vazio do contrato: nunca é jogado (toda ação é recusada). */
function estadoVazio(): EstadoDoConnect {
  return {
    v: 1,
    id: '',
    origem: 'livre',
    data: null,
    n: 5,
    nivel: 1,
    semente: 0,
    algoritmo: ALGORITMO,
    fase: '',
    caminhos: [],
    desfazer: [],
    refazer: [],
    tempo: { acumulado: 0, desde: null },
    dicas: 0,
    dicasVistas: [],
    fim: null,
  };
}

/* ------------------------------------------------------------------ O que é um tabuleiro válido */

/** Uma lista de caminhos bem formada: só números de casas. Se eles valem na fase, é outra conta. */
function ehListaDeCaminhos(x: unknown): x is number[][] {
  return Array.isArray(x) && x.length <= MAXIMO_DE_CORES && x.every(ehCaminho);
}

function ehCaminho(x: unknown): x is number[] {
  return Array.isArray(x) && x.length <= 81 && x.every((casa) => inteiro(casa, 0, 80));
}

/**
 * Um caminho por cor, que sai de uma peça dela, anda por casas vizinhas, não cruza ninguém, não
 * passa por peça alheia e acaba ao chegar na outra peça.
 */
function tabuleiroValido(fase: Fase, caminhos: readonly Caminho[]): boolean {
  if (caminhos.length !== fase.pares.length) return false;
  const pecas = pecasDe(fase);
  const usadas = new Set<number>();
  return caminhos.every((c, cor) => {
    if (!c.length) return true;
    if (c.length === 1 || pecas.get(c[0]) !== cor || !continuo(fase.n, c)) return false;
    return c.every((casa, j) => {
      if (casa >= fase.n * fase.n || usadas.has(casa)) return false;
      usadas.add(casa);
      const dona = pecas.get(casa);
      return dona === undefined || (dona === cor && (j === 0 || j === c.length - 1));
    });
  });
}

const igual = (a: Caminho, b: Caminho) => a.length === b.length && a.every((casa, j) => casa === b[j]);

/* ------------------------------------------------------------------ Jogadas */

function parar(tempo: EstadoDoConnect['tempo'], agora: number): EstadoDoConnect['tempo'] {
  return tempo.desde === null ? tempo : { acumulado: tempo.acumulado + passado(tempo.desde, agora), desde: null };
}

/** Põe os caminhos no tabuleiro, liga o relógio se estava parado e vê se o piso ficou pronto. */
function mexer(estado: EstadoDoConnect, caminhos: readonly Caminho[], agora: number): Pick<EstadoDoConnect, 'caminhos' | 'tempo' | 'fim'> {
  const correndo = estado.tempo.desde === null ? { ...estado.tempo, desde: agora } : estado.tempo;
  if (!situacao(faseDoEstado(estado), caminhos).pronto) return { caminhos, tempo: correndo, fim: null };
  const tempo = parar(correndo, agora);
  return { caminhos, tempo, fim: { em: agora, tempo: tempo.acumulado } };
}

/** Uma jogada nova: vira um passo do desfazer e esvazia o refazer. Nada mudou: o mesmo estado. */
function jogar(estado: EstadoDoConnect, caminhos: readonly Caminho[], agora: number): EstadoDoConnect {
  const trocas: Troca[] = [];
  caminhos.forEach((depois, cor) => {
    const antes = estado.caminhos[cor];
    if (!igual(antes, depois)) trocas.push([cor, antes, depois]);
  });
  if (!trocas.length) return estado;
  const desfazer = [...estado.desfazer, trocas].slice(-TETO_DO_DESFAZER);
  return { ...estado, ...mexer(estado, caminhos, agora), desfazer, refazer: [] };
}

function trocar(caminhos: readonly Caminho[], trocas: readonly Troca[], lado: 'antes' | 'depois'): readonly Caminho[] {
  const novos = [...caminhos];
  for (const [cor, antes, depois] of trocas) novos[cor] = lado === 'antes' ? antes : depois;
  return novos;
}

function desfazer(estado: EstadoDoConnect, agora: number): EstadoDoConnect {
  const trocas = estado.desfazer.at(-1);
  if (!trocas) throw new AcaoInvalida('Nada para desfazer.');
  return {
    ...estado,
    ...mexer(estado, trocar(estado.caminhos, trocas, 'antes'), agora),
    desfazer: estado.desfazer.slice(0, -1),
    refazer: [...estado.refazer, trocas],
  };
}

function refazer(estado: EstadoDoConnect, agora: number): EstadoDoConnect {
  const trocas = estado.refazer.at(-1);
  if (!trocas) throw new AcaoInvalida('Nada para refazer.');
  return {
    ...estado,
    ...mexer(estado, trocar(estado.caminhos, trocas, 'depois'), agora),
    desfazer: [...estado.desfazer, trocas],
    refazer: estado.refazer.slice(0, -1),
  };
}

function riscar(estado: EstadoDoConnect, caminhos: readonly Caminho[], agora: number): EstadoDoConnect {
  // Só a peça, sem andar, é o mesmo que nada riscado.
  const limpos = caminhos.map((c) => (c.length === 1 ? [] : c));
  if (!tabuleiroValido(faseDoEstado(estado), limpos)) throw new AcaoInvalida('Esse caminho não dá.');
  return jogar(estado, limpos, agora);
}

function apagar(estado: EstadoDoConnect, cor: number, agora: number): EstadoDoConnect {
  if (!estado.caminhos[cor]?.length) throw new AcaoInvalida('Nada para apagar.');
  return jogar(
    estado,
    estado.caminhos.map((c, k) => (k === cor ? [] : c)),
    agora,
  );
}

/** A dica vista vai para o fim da lista, no maior degrau a que já chegou; as mais antigas saem. */
function verDica(estado: EstadoDoConnect, chave: string, degrau: 1 | 2 | 3): EstadoDoConnect {
  const antes = degrauVisto(estado, chave);
  const vista: DicaVista = { chave, degrau: antes > degrau ? (antes as 1 | 2 | 3) : degrau };
  return {
    ...estado,
    dicas: estado.dicas + (antes ? 0 : 1),
    dicasVistas: [...estado.dicasVistas.filter((d) => d.chave !== chave), vista].slice(-DICAS_LEMBRADAS),
  };
}

function aplicar(estado: EstadoDoConnect, acao: AcaoDoConnect, { agora }: Pick<Contexto, 'agora'>): EstadoDoConnect {
  if (!estado.id) throw new AcaoInvalida('Nenhuma partida aberta.');
  // Já parado (inclusive depois do fim) não é erro: a tela pausa ao sair sem perguntar.
  if (acao.tipo === 'pausar') return estado.tempo.desde === null ? estado : { ...estado, tempo: parar(estado.tempo, agora) };
  if (estado.fim) throw new AcaoInvalida('A partida acabou.');
  switch (acao.tipo) {
    case 'riscar':
      return riscar(estado, acao.caminhos, agora);
    case 'apagar':
      return apagar(estado, acao.cor, agora);
    case 'desfazer':
      return desfazer(estado, agora);
    case 'refazer':
      return refazer(estado, agora);
    case 'recomecar':
      return jogar(
        estado,
        estado.caminhos.map(() => []),
        agora,
      );
    case 'continuar':
      return estado.tempo.desde === null ? { ...estado, tempo: { ...estado.tempo, desde: agora } } : estado;
    case 'dica':
      return verDica(estado, acao.chave, acao.degrau);
  }
}

/* ------------------------------------------------------------------ Ações vindas da tela */

const SEM_DADOS = ['desfazer', 'refazer', 'recomecar', 'pausar', 'continuar'] as const;

/** A chave mais longa lista um caminho inteiro do 9×9 (~250 letras). */
const ehChave = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 400;
const ehDegrau = (x: unknown): x is 1 | 2 | 3 => inteiro(x, 1, 3);
const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function lerAcao(entrada: unknown): AcaoDoConnect {
  if (!ehObjeto(entrada)) throw new AcaoInvalida('Ação inválida.');
  switch (entrada.tipo) {
    case 'riscar':
      if (!ehListaDeCaminhos(entrada.caminhos)) throw new AcaoInvalida('Caminho inválido.');
      // Cópia: a tela pode continuar mexendo nas listas dela.
      return { tipo: 'riscar', caminhos: entrada.caminhos.map((c) => [...c]) };
    case 'apagar':
      if (!inteiro(entrada.cor, 0, MAXIMO_DE_CORES - 1)) throw new AcaoInvalida('Cor inválida.');
      return { tipo: 'apagar', cor: entrada.cor };
    case 'dica':
      if (!ehChave(entrada.chave) || !ehDegrau(entrada.degrau)) throw new AcaoInvalida('Dica inválida.');
      return { tipo: 'dica', chave: entrada.chave, degrau: entrada.degrau };
  }
  const simples = SEM_DADOS.find((tipo) => tipo === entrada.tipo);
  if (!simples) throw new AcaoInvalida('Ação inválida.');
  return { tipo: simples };
}

export const regrasDoConnect = definirRegras<EstadoDoConnect, AcaoDoConnect, EstadoDoConnect>({
  inicial: estadoVazio,
  lerAcao,
  aplicar,
  // Sem segredo entre jogadores: a visão é o próprio estado.
  visao: (estado) => estado,
});

/* ------------------------------------------------------------------ Save */

export interface SaveDoConnect {
  v: 1;
  /** A mais recente: o "Continuar" e o resumo do catálogo. */
  ativa: Origem;
  livre?: EstadoDoConnect;
  diario?: EstadoDoConnect;
}

const ORIGENS: readonly Origem[] = ['livre', 'diario'];
const outraOrigem = (origem: Origem): Origem => (origem === 'livre' ? 'diario' : 'livre');

const naoNegativo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;

function ehTroca(x: unknown): x is Troca {
  return Array.isArray(x) && x.length === 3 && inteiro(x[0], 0, MAXIMO_DE_CORES - 1) && ehCaminho(x[1]) && ehCaminho(x[2]);
}

/**
 * Anda pelo histórico até o fim, do último passo para o primeiro. Cada troca tem de partir do que
 * está no tabuleiro, e cada parada tem de ser um tabuleiro válido.
 */
function historicoValido(passos: unknown, fase: Fase, inicio: readonly Caminho[], lado: 'antes' | 'depois'): boolean {
  if (!Array.isArray(passos) || passos.length > TETO_DO_DESFAZER) return false;
  let atual = inicio;
  for (let i = passos.length - 1; i >= 0; i--) {
    const trocas: unknown = passos[i];
    if (!Array.isArray(trocas) || !trocas.length || !trocas.every(ehTroca)) return false;
    if (new Set(trocas.map(([cor]) => cor)).size !== trocas.length) return false;
    const parteDaqui = trocas.every(([cor, antes, depois]) => cor < atual.length && igual(atual[cor], lado === 'antes' ? depois : antes));
    if (!parteDaqui) return false;
    atual = trocar(atual, trocas, lado);
    if (!tabuleiroValido(fase, atual)) return false;
  }
  return true;
}

/** Quem é a partida: a origem, a data e o id precisam concordar. */
function identidadeValida(e: Record<string, unknown>, origem: Origem): boolean {
  if (e.v !== 1 || e.origem !== origem) return false;
  if (origem === 'diario') return ehData(e.data) && e.id === `d:${e.data}`;
  return e.data === null && typeof e.id === 'string' && e.id.startsWith('l:') && e.id.length <= 60;
}

function dicasValidas(e: Record<string, unknown>): boolean {
  const vistas = e.dicasVistas;
  if (!Array.isArray(vistas) || vistas.length > DICAS_LEMBRADAS) return false;
  if (!vistas.every((d: unknown) => ehObjeto(d) && ehChave(d.chave) && ehDegrau(d.degrau))) return false;
  return inteiro(e.dicas, vistas.length, Number.MAX_SAFE_INTEGER);
}

/**
 * Confere tudo o que poderia quebrar a tela. Outro ALGORITMO não é problema: a fase inteira está no
 * save. A solução única não é conferida de novo (o cérebro custaria caro ao abrir o app).
 */
function lerPartida(e: unknown, origem: Origem): EstadoDoConnect | null {
  if (!ehObjeto(e) || !identidadeValida(e, origem)) return null;
  if (!NIVEIS.includes(e.nivel as Nivel) || !inteiro(e.semente, 0, 0xffffffff) || !inteiro(e.algoritmo, 1, Number.MAX_SAFE_INTEGER)) return null;
  const lida = decodificar(e.fase);
  if (!lida || lida.n !== e.n) return null;
  const fase = faseDe(lida.n, lida.solucao);
  if (!ehListaDeCaminhos(e.caminhos) || !tabuleiroValido(fase, e.caminhos)) return null;
  if (!historicoValido(e.desfazer, fase, e.caminhos, 'antes') || !historicoValido(e.refazer, fase, e.caminhos, 'depois')) return null;
  if (!dicasValidas(e)) return null;

  const { tempo, fim } = e;
  if (!ehObjeto(tempo) || !naoNegativo(tempo.acumulado) || !(tempo.desde === null || naoNegativo(tempo.desde))) return null;
  if (fim !== null && (!ehObjeto(fim) || !naoNegativo(fim.em) || !naoNegativo(fim.tempo) || tempo.desde !== null)) return null;
  // Pronto sem fim, ou fim com o piso aberto, travaria a partida.
  if (situacao(fase, e.caminhos).pronto !== (fim !== null)) return null;
  return e as unknown as EstadoDoConnect;
}

/** Lê o save e descarta só a partida estragada. Nunca lança erro. */
export function lerSave(dados: unknown): { save: SaveDoConnect | null; descartou: boolean } {
  if (dados === null || dados === undefined) return { save: null, descartou: false };
  if (!ehObjeto(dados) || dados.v !== 1) return { save: null, descartou: true };
  const save: SaveDoConnect = { v: 1, ativa: 'livre' };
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

function pausada(e: EstadoDoConnect, agora: number): EstadoDoConnect {
  return e.tempo.desde === null ? e : { ...e, tempo: parar(e.tempo, agora) };
}

/** Guarda a partida no seu espaço e a torna a ativa. Só um relógio corre: a outra é pausada. */
export function guardarPartida(s: SaveDoConnect | null, e: EstadoDoConnect, agora: number): SaveDoConnect {
  const novo: SaveDoConnect = { v: 1, ativa: e.origem, [e.origem]: e };
  const outra = outraOrigem(e.origem);
  const guardada = s?.[outra];
  if (guardada) novo[outra] = pausada(guardada, agora);
  return novo;
}

/** Tira a partida que acabou. Sobrou a outra: ela vira a ativa; nenhuma: null (apagar o save). */
export function tirarPartida(s: SaveDoConnect, origem: Origem): SaveDoConnect | null {
  const outra = outraOrigem(origem);
  const resto = s[outra];
  return resto ? { v: 1, ativa: outra, [outra]: resto } : null;
}

/**
 * Ao reabrir o app: o relógio que estava correndo para no instante do último save. O tempo entre o
 * save e o fechamento se perde, a favor de quem joga.
 */
export function pausarAoAbrir(s: SaveDoConnect, salvoEm: number): SaveDoConnect {
  const novo: SaveDoConnect = { ...s };
  for (const origem of ORIGENS) {
    const partida = s[origem];
    if (partida) novo[origem] = pausada(partida, salvoEm);
  }
  return novo;
}

/** A linha do catálogo: "Connect · 7×7 · Médio", "Connect · Desafio do dia". */
export function resumoDoSave(s: SaveDoConnect): string {
  const partida = s[s.ativa];
  return !partida || s.ativa === 'diario' ? 'Connect · Desafio do dia' : `Connect · ${rotuloDaFase(partida.n, partida.nivel)}`;
}
