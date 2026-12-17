/**
 * Regras da partida de Sudoku (docs/jogos/sudoku-design.md, 7.4 e 7.5), puras, no formato
 * RegrasOnline: rodam em criarPartidaLocal, no celular.
 *
 * - Cada célula é um inteiro: bits 0–3 = valor (0 = vazia); bits 4–12 = as 9 anotações.
 *   Se é pista vem do texto `pistas`, não da célula.
 * - Toda ação que muda células é UMA jogada no desfazer: trincas [celula, antes, depois, ...],
 *   a primeira é a casa tocada. Uma jogada nova esvazia o refazer.
 * - Relógio só pelo ctx.agora. `inicial()` é um estado vazio que nunca é jogado: a partida
 *   nasce de `novaPartida` e entra em criarPartidaLocal pelo `retomar`.
 * - O save guarda DUAS partidas (livre e do dia; decisão 12.3) e só um relógio corre.
 */
import { AcaoInvalida, definirRegras, type Contexto } from '../../core/sala/contrato';
import { TODOS, UNIDADES, VIZINHOS, bit, estaCompleta, lerGrade } from './motor/geometria';
import { ALGORITMO } from './motor/niveis';
import { contarSolucoes } from './motor/solucoes';
import type { Nivel } from './motor/tecnicas';

/* ------------------------------------------------------------------ Tipos */

/** Versão do formato do estado; outra versão é descartada. */
export const VERSAO = 1;
/** Versão do formato do save (as duas partidas). */
export const VERSAO_DO_SAVE = 1;
/** O desfazer guarda no máximo isto de jogadas (as mais antigas saem; design 7.5). */
export const TRAVA_DO_DESFAZER = 2000;

export type Origem = 'livre' | 'diario';

export interface Tempo {
  acumulado: number;
  /** Desde quando o relógio corre; null = pausado. */
  desde: number | null;
}

export interface Ajudas {
  /** Passos que tiveram dica. */
  dicas: number;
  preencheu: boolean;
  /** "Mostrar erros: Na hora" em algum momento. */
  errosNaHora: boolean;
  verificou: number;
}

export interface Fim {
  tipo: 'resolvida' | 'desistiu';
  em: number;
  /** Tempo de jogo no fim (ms). */
  tempo: number;
  viuSolucao?: true;
}

export interface EstadoDoSudoku {
  v: typeof VERSAO;
  /** Versão do gerador que fez ESTE puzzle (um antigo não invalida a partida). */
  algoritmo: number;
  /** 'd:2026-12-17' ou 'l:<semente>:<iniciadaEm>'. */
  id: string;
  origem: Origem;
  nivel: Nivel;
  semente: number;
  /** 81 caracteres, '.' = vazia. */
  pistas: string;
  solucao: string;
  /** 81 inteiros: valor nos bits 0–3, anotações nos bits 4–12. */
  celulas: number[];
  desfazer: number[][];
  refazer: number[][];
  tempo: Tempo;
  ajudas: Ajudas;
  /** Ordem em que as caixas (0–8) foram completadas. */
  caixas: number[];
  /** Casas com o risco de "Verificar agora" ou da dica de erro. */
  marcados: number[];
  /** Conflitos mostrados por [10] no modo "Nunca". */
  revelados: number[];
  fim: Fim | null;
}

export interface Eliminar {
  celula: number;
  mascara: number;
}

export type AcaoDoSudoku =
  | { tipo: 'numero'; celula: number; digito: number }
  | { tipo: 'anotar'; celula: number; digito: number }
  | { tipo: 'apagar'; celula: number; alvo: 'numero' | 'anotacoes' }
  | { tipo: 'desfazer' }
  | { tipo: 'refazer' }
  | { tipo: 'preencherAnotacoes' }
  /** Conta a dica (degrau 1 de um passo novo). */
  | { tipo: 'usarDica' }
  /** Aplica a dica: as regras só conferem (casa vazia, dígito da solução, nada tira o certo). */
  | { tipo: 'aplicarDica'; celula: number; digito: number; eliminar: Eliminar[] }
  /** Degrau 3 da dica de erro: o número errado ganha o risco. */
  | { tipo: 'marcarErro'; celula: number }
  | { tipo: 'verificar' }
  | { tipo: 'voltarAoCerto' }
  /** [10] no modo "Nunca": os conflitos de agora ficam à vista até serem resolvidos. */
  | { tipo: 'revelarConflitos' }
  | { tipo: 'pausar' }
  | { tipo: 'continuar' }
  | { tipo: 'marcarAjuda'; errosNaHora: true }
  | { tipo: 'recomecar' }
  | { tipo: 'desistir' }
  | { tipo: 'mostrarSolucao' };

/* ------------------------------------------------------------------ Células */

export const MASCARA_DO_VALOR = 0xf;
const DESLOCAMENTO = 4;

export function valorDe(celula: number): number {
  return celula & MASCARA_DO_VALOR;
}

/** As anotações (máscara de 9 bits, o dígito d é o bit d − 1). */
export function notasDe(celula: number): number {
  return (celula >>> DESLOCAMENTO) & TODOS;
}

export function montarCelula(valor: number, notas = 0): number {
  return valor | (notas << DESLOCAMENTO);
}

/** O dígito da pista (0 se a casa não é pista). */
export function pistaEm(estado: EstadoDoSudoku, celula: number): number {
  const ch = estado.pistas.charCodeAt(celula) - 48;
  return ch >= 1 && ch <= 9 ? ch : 0;
}

export function solucaoEm(estado: EstadoDoSudoku, celula: number): number {
  return estado.solucao.charCodeAt(celula) - 48;
}

/** Os valores do tabuleiro (0 = vazia), como grade do motor. */
export function valoresDe(celulas: readonly number[]): Int8Array {
  const grade = new Int8Array(81);
  for (let i = 0; i < 81; i++) grade[i] = valorDe(celulas[i]);
  return grade;
}

/** Quantas vezes cada dígito está no tabuleiro (índice 1–9). */
export function contagemDeDigitos(celulas: readonly number[]): number[] {
  const n = new Array<number>(10).fill(0);
  for (const c of celulas) n[valorDe(c)]++;
  return n;
}

/** Os 9 já estão no tabuleiro: a tecla fica apagada. */
export function digitoEsgotado(celulas: readonly number[], digito: number): boolean {
  let n = 0;
  for (const c of celulas) if (valorDe(c) === digito) n++;
  return n >= 9;
}

/** As casas do jogador cujo número não bate com a solução. */
export function numerosErrados(estado: EstadoDoSudoku, celulas = estado.celulas): number[] {
  const errados: number[] = [];
  for (let i = 0; i < 81; i++) {
    const v = valorDe(celulas[i]);
    if (v && !pistaEm(estado, i) && v !== solucaoEm(estado, i)) errados.push(i);
  }
  return errados;
}

/** As casas com número repetido em alguma unidade. */
export function casasEmConflito(celulas: readonly number[]): Set<number> {
  const conflito = new Set<number>();
  for (const unidade of UNIDADES) {
    const onde = new Array<number>(10).fill(-1);
    for (const i of unidade) {
      const v = valorDe(celulas[i]);
      if (!v) continue;
      if (onde[v] >= 0) {
        conflito.add(onde[v]);
        conflito.add(i);
      } else onde[v] = i;
    }
  }
  return conflito;
}

/** Tempo de jogo (ms) no instante `agora`. */
export function tempoDe(estado: EstadoDoSudoku, agora: number): number {
  const { acumulado, desde } = estado.tempo;
  return desde === null ? acumulado : acumulado + Math.max(0, agora - desde);
}

/** A data ('AAAA-MM-DD') do puzzle do dia, ou null na partida livre. */
export function dataDoDiario(estado: EstadoDoSudoku): string | null {
  return estado.origem === 'diario' ? estado.id.slice(2) : null;
}

/* ------------------------------------------------------------------ Partida nova */

export interface PuzzleParaJogar {
  pistas: string;
  solucao: string;
  nivel: Nivel;
  semente: number;
  /** Padrão: o ALGORITMO atual. */
  algoritmo?: number;
}

export type NovaPartida = PuzzleParaJogar & { agora: number } & ({ origem: 'livre' } | { origem: 'diario'; data: string });

function celulasIniciais(pistas: string): number[] {
  return Array.from(lerGrade(pistas), (v) => montarCelula(v));
}

/** Uma partida nova, com o relógio correndo desde `agora`. Lança Error se o puzzle não servir. */
export function novaPartida(p: NovaPartida): EstadoDoSudoku {
  if (!puzzleCoerente(p.pistas, p.solucao) || !inteiro(p.semente, 0, 0xffffffff)) throw new Error('Puzzle inválido.');
  const celulas = celulasIniciais(p.pistas);
  return {
    v: VERSAO,
    algoritmo: p.algoritmo ?? ALGORITMO,
    id: p.origem === 'diario' ? `d:${p.data}` : `l:${p.semente}:${p.agora}`,
    origem: p.origem,
    nivel: p.nivel,
    semente: p.semente,
    pistas: p.pistas,
    solucao: p.solucao,
    celulas,
    desfazer: [],
    refazer: [],
    tempo: { acumulado: 0, desde: p.agora },
    ajudas: { dicas: 0, preencheu: false, errosNaHora: false, verificou: 0 },
    caixas: atualizarCaixas([], celulas),
    marcados: [],
    revelados: [],
    fim: null,
  };
}

/** Estado vazio do contrato: nunca é jogado (toda ação é recusada). */
export function estadoVazio(): EstadoDoSudoku {
  const vazio = '.'.repeat(81);
  return {
    v: VERSAO,
    algoritmo: ALGORITMO,
    id: '',
    origem: 'livre',
    nivel: 1,
    semente: 0,
    pistas: vazio,
    solucao: vazio,
    celulas: new Array<number>(81).fill(0),
    desfazer: [],
    refazer: [],
    tempo: { acumulado: 0, desde: null },
    ajudas: { dicas: 0, preencheu: false, errosNaHora: false, verificou: 0 },
    caixas: [],
    marcados: [],
    revelados: [],
    fim: null,
  };
}

/* ------------------------------------------------------------------ Jogadas */

/** As caixas que continuam completas ficam na ordem; as que completaram agora entram no fim. */
function atualizarCaixas(caixas: readonly number[], celulas: readonly number[]): number[] {
  const cheia = (cx: number) => UNIDADES[18 + cx].every((i) => valorDe(celulas[i]) > 0);
  const lista = caixas.filter(cheia);
  for (let cx = 0; cx < 9; cx++) if (!lista.includes(cx) && cheia(cx)) lista.push(cx);
  return lista;
}

function parar(tempo: Tempo, agora: number): Tempo {
  return tempo.desde === null ? tempo : { acumulado: tempo.acumulado + Math.max(0, agora - tempo.desde), desde: null };
}

/**
 * Aplica as trincas nas células e acerta o que depende delas: caixas, marcas e a vitória.
 * `lado` 1 aplica o "depois"; 2 aplica o "antes" (desfazer).
 */
function mexer(estado: EstadoDoSudoku, trincas: readonly number[], lado: 1 | 2, agora: number): Pick<EstadoDoSudoku, 'celulas' | 'caixas' | 'marcados' | 'revelados' | 'fim' | 'tempo'> {
  const celulas = estado.celulas.slice();
  const mudou = new Set<number>();
  for (let k = 0; k < trincas.length; k += 3) {
    const i = trincas[k];
    const novo = lado === 1 ? trincas[k + 2] : trincas[k + 1];
    if (valorDe(novo) !== valorDe(celulas[i])) mudou.add(i);
    celulas[i] = novo;
  }
  const conflitos = casasEmConflito(celulas);
  const marcados = estado.marcados.filter((i) => !mudou.has(i));
  const revelados = estado.revelados.filter((i) => !mudou.has(i) && conflitos.has(i));
  const caixas = atualizarCaixas(estado.caixas, celulas);
  let { fim, tempo } = estado;
  if (estaCompleta(valoresDe(celulas))) {
    tempo = parar(tempo, agora);
    fim = { tipo: 'resolvida', em: agora, tempo: tempo.acumulado };
  }
  return { celulas, caixas, marcados, revelados, fim, tempo };
}

/** Uma jogada nova: as mudanças (casa → célula nova), a casa tocada primeiro. */
function jogar(estado: EstadoDoSudoku, mudancas: Map<number, number>, agora: number): EstadoDoSudoku {
  const trincas: number[] = [];
  for (const [i, depois] of mudancas) {
    const antes = estado.celulas[i];
    if (antes !== depois) trincas.push(i, antes, depois);
  }
  if (!trincas.length) return estado;
  let desfazer = [...estado.desfazer, trincas];
  if (desfazer.length > TRAVA_DO_DESFAZER) desfazer = desfazer.slice(-TRAVA_DO_DESFAZER);
  return { ...estado, ...mexer(estado, trincas, 1, agora), desfazer, refazer: [] };
}

/** Coloca o número e apaga essa anotação nos 20 vizinhos (sempre). */
function colocar(estado: EstadoDoSudoku, mudancas: Map<number, number>, celula: number, digito: number): void {
  mudancas.set(celula, montarCelula(digito));
  const fora = ~(bit(digito) << DESLOCAMENTO);
  for (const v of VIZINHOS[celula]) {
    const atual = mudancas.get(v) ?? estado.celulas[v];
    if (!valorDe(atual)) mudancas.set(v, atual & fora);
  }
}

function exigirJogavel(estado: EstadoDoSudoku): void {
  if (!estado.id) throw new AcaoInvalida('Nenhuma partida aberta.');
  if (estado.fim) throw new AcaoInvalida('A partida acabou.');
}

function exigirCorrendo(estado: EstadoDoSudoku): void {
  exigirJogavel(estado);
  if (estado.tempo.desde === null) throw new AcaoInvalida('A partida está pausada.');
}

function exigirNaoPista(estado: EstadoDoSudoku, celula: number): void {
  if (pistaEm(estado, celula)) throw new AcaoInvalida('Esse número veio impresso.');
}

function exigirNaoEsgotado(estado: EstadoDoSudoku, digito: number): void {
  if (digitoEsgotado(estado.celulas, digito)) throw new AcaoInvalida(`Os ${digito} estão no tabuleiro.`);
}

function numero(estado: EstadoDoSudoku, celula: number, digito: number, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  exigirNaoPista(estado, celula);
  // Tecla apagada nunca muda o tabuleiro, nem para tirar o próprio número ([5], [7]).
  exigirNaoEsgotado(estado, digito);
  const mudancas = new Map<number, number>();
  if (valorDe(estado.celulas[celula]) === digito) mudancas.set(celula, 0);
  else colocar(estado, mudancas, celula, digito);
  return jogar(estado, mudancas, agora);
}

function anotar(estado: EstadoDoSudoku, celula: number, digito: number, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  exigirNaoPista(estado, celula);
  const atual = estado.celulas[celula];
  if (valorDe(atual)) throw new AcaoInvalida('Apague o número para anotar.');
  const ligar = !(notasDe(atual) & bit(digito));
  if (ligar) exigirNaoEsgotado(estado, digito);
  return jogar(estado, new Map([[celula, atual ^ (bit(digito) << DESLOCAMENTO)]]), agora);
}

function apagar(estado: EstadoDoSudoku, celula: number, alvo: 'numero' | 'anotacoes', agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  exigirNaoPista(estado, celula);
  const atual = estado.celulas[celula];
  const tem = alvo === 'numero' ? valorDe(atual) : notasDe(atual);
  if (!tem) throw new AcaoInvalida('Nada para apagar.');
  return jogar(estado, new Map([[celula, alvo === 'numero' ? 0 : valorDe(atual)]]), agora);
}

function desfazer(estado: EstadoDoSudoku, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  const trincas = estado.desfazer.at(-1);
  if (!trincas) throw new AcaoInvalida('Nada para desfazer.');
  return {
    ...estado,
    ...mexer(estado, trincas, 2, agora),
    desfazer: estado.desfazer.slice(0, -1),
    refazer: [...estado.refazer, trincas],
  };
}

function refazer(estado: EstadoDoSudoku, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  const trincas = estado.refazer.at(-1);
  if (!trincas) throw new AcaoInvalida('Nada para refazer.');
  return {
    ...estado,
    ...mexer(estado, trincas, 1, agora),
    desfazer: [...estado.desfazer, trincas].slice(-TRAVA_DO_DESFAZER),
    refazer: estado.refazer.slice(0, -1),
  };
}

/** O que a regra ainda permite em cada casa vazia (só pelos números do tabuleiro). */
export function permitidos(celulas: readonly number[], celula: number): number {
  let usados = 0;
  for (const v of VIZINHOS[celula]) {
    const d = valorDe(celulas[v]);
    if (d) usados |= bit(d);
  }
  return TODOS & ~usados;
}

function preencherAnotacoes(estado: EstadoDoSudoku, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  const mudancas = new Map<number, number>();
  for (let i = 0; i < 81; i++) {
    const atual = estado.celulas[i];
    if (valorDe(atual)) continue;
    const pode = permitidos(estado.celulas, i);
    // Onde já anotou, fica só o que está nas duas listas: nunca volta um número tirado de propósito.
    const notas = notasDe(atual) ? notasDe(atual) & pode : pode;
    mudancas.set(i, montarCelula(0, notas));
  }
  const ajudado = { ...estado, ajudas: { ...estado.ajudas, preencheu: true } };
  return jogar(ajudado, mudancas, agora);
}

function aplicarDica(estado: EstadoDoSudoku, acao: Extract<AcaoDoSudoku, { tipo: 'aplicarDica' }>, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  const { celula, digito, eliminar } = acao;
  const confere =
    !pistaEm(estado, celula) &&
    !valorDe(estado.celulas[celula]) &&
    solucaoEm(estado, celula) === digito &&
    !digitoEsgotado(estado.celulas, digito) &&
    eliminar.every((e) => !(e.mascara & bit(solucaoEm(estado, e.celula))));
  if (!confere) throw new AcaoInvalida('Essa dica não confere com o tabuleiro.');
  const mudancas = new Map<number, number>();
  colocar(estado, mudancas, celula, digito);
  for (const e of eliminar) {
    const atual = mudancas.get(e.celula) ?? estado.celulas[e.celula];
    if (!valorDe(atual)) mudancas.set(e.celula, atual & ~(e.mascara << DESLOCAMENTO));
  }
  return jogar(estado, mudancas, agora);
}

/**
 * O último ponto em que todos os números do jogador batiam com a solução: volta o histórico
 * sem tirar nada dele. Se o histórico acabar antes (trava), apaga os errados que sobraram.
 * `jogadas`: quantas jogadas isso desfaz ("desfaz 6 jogadas"). null: já está tudo certo.
 */
export function pontoCerto(estado: EstadoDoSudoku): { celulas: number[]; jogadas: number } | null {
  if (!numerosErrados(estado).length) return null;
  const celulas = estado.celulas.slice();
  let jogadas = 0;
  for (let j = estado.desfazer.length - 1; j >= 0; j--) {
    const trincas = estado.desfazer[j];
    for (let k = 0; k < trincas.length; k += 3) celulas[trincas[k]] = trincas[k + 1];
    jogadas++;
    if (!numerosErrados(estado, celulas).length) return { celulas, jogadas };
  }
  for (const i of numerosErrados(estado, celulas)) celulas[i] = 0;
  return { celulas, jogadas };
}

function voltarAoCerto(estado: EstadoDoSudoku, agora: number): EstadoDoSudoku {
  exigirCorrendo(estado);
  const ponto = pontoCerto(estado);
  if (!ponto) throw new AcaoInvalida('Todos os números estão certos.');
  const mudancas = new Map<number, number>();
  ponto.celulas.forEach((c, i) => mudancas.set(i, c));
  return jogar(estado, mudancas, agora);
}

function marcar(lista: readonly number[], novos: Iterable<number>): number[] {
  const todos = new Set([...lista, ...novos]);
  return [...todos].sort((a, b) => a - b);
}

function recomecar(estado: EstadoDoSudoku, agora: number): EstadoDoSudoku {
  if (!estado.id) throw new AcaoInvalida('Nenhuma partida aberta.');
  if (estado.fim?.tipo === 'resolvida' || estado.fim?.viuSolucao) throw new AcaoInvalida('A partida acabou.');
  const celulas = celulasIniciais(estado.pistas);
  // As ajudas continuam: o puzzle já foi ajudado (decisão 12.11).
  return {
    ...estado,
    celulas,
    desfazer: [],
    refazer: [],
    tempo: { acumulado: 0, desde: agora },
    caixas: atualizarCaixas([], celulas),
    marcados: [],
    revelados: [],
    fim: null,
  };
}

export function aplicarAcao(estado: EstadoDoSudoku, acao: AcaoDoSudoku, ctx: Pick<Contexto, 'agora'>): EstadoDoSudoku {
  const { agora } = ctx;
  switch (acao.tipo) {
    case 'numero':
      return numero(estado, acao.celula, acao.digito, agora);
    case 'anotar':
      return anotar(estado, acao.celula, acao.digito, agora);
    case 'apagar':
      return apagar(estado, acao.celula, acao.alvo, agora);
    case 'desfazer':
      return desfazer(estado, agora);
    case 'refazer':
      return refazer(estado, agora);
    case 'preencherAnotacoes':
      return preencherAnotacoes(estado, agora);
    case 'usarDica':
      exigirCorrendo(estado);
      return { ...estado, ajudas: { ...estado.ajudas, dicas: estado.ajudas.dicas + 1 } };
    case 'aplicarDica':
      return aplicarDica(estado, acao, agora);
    case 'marcarErro':
      exigirCorrendo(estado);
      if (!numerosErrados(estado).includes(acao.celula)) throw new AcaoInvalida('Esse número não está errado.');
      return { ...estado, marcados: marcar(estado.marcados, [acao.celula]) };
    case 'verificar':
      exigirCorrendo(estado);
      return {
        ...estado,
        ajudas: { ...estado.ajudas, verificou: estado.ajudas.verificou + 1 },
        marcados: marcar(estado.marcados, numerosErrados(estado)),
      };
    case 'voltarAoCerto':
      return voltarAoCerto(estado, agora);
    case 'revelarConflitos':
      exigirJogavel(estado);
      return { ...estado, revelados: marcar(estado.revelados, casasEmConflito(estado.celulas)) };
    case 'pausar':
      // Já parado (inclusive depois do fim) não é erro: a tela pausa ao sair da tela sem perguntar.
      if (estado.tempo.desde === null) return estado;
      exigirJogavel(estado);
      return { ...estado, tempo: parar(estado.tempo, agora) };
    case 'continuar':
      exigirJogavel(estado);
      return estado.tempo.desde !== null ? estado : { ...estado, tempo: { ...estado.tempo, desde: agora } };
    case 'marcarAjuda':
      exigirJogavel(estado);
      return estado.ajudas.errosNaHora ? estado : { ...estado, ajudas: { ...estado.ajudas, errosNaHora: true } };
    case 'recomecar':
      return recomecar(estado, agora);
    case 'desistir': {
      exigirJogavel(estado);
      const tempo = parar(estado.tempo, agora);
      return { ...estado, tempo, fim: { tipo: 'desistiu', em: agora, tempo: tempo.acumulado } };
    }
    case 'mostrarSolucao':
      if (estado.fim?.tipo !== 'desistiu') throw new AcaoInvalida('Só depois de desistir.');
      return estado.fim.viuSolucao ? estado : { ...estado, fim: { ...estado.fim, viuSolucao: true } };
  }
}

/* ------------------------------------------------------------------ Ações vindas da tela */

const inteiro = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

const SEM_DADOS = ['desfazer', 'refazer', 'preencherAnotacoes', 'usarDica', 'verificar', 'voltarAoCerto', 'revelarConflitos', 'pausar', 'continuar', 'recomecar', 'desistir', 'mostrarSolucao'] as const;

export function lerAcao(entrada: unknown): AcaoDoSudoku {
  if (typeof entrada !== 'object' || entrada === null) throw new AcaoInvalida('Ação inválida.');
  const a = entrada as Record<string, unknown>;
  const celula = () => {
    if (!inteiro(a.celula, 0, 80)) throw new AcaoInvalida('Casa inválida.');
    return a.celula;
  };
  const digito = () => {
    if (!inteiro(a.digito, 1, 9)) throw new AcaoInvalida('Número inválido.');
    return a.digito;
  };
  switch (a.tipo) {
    case 'numero':
    case 'anotar':
      return { tipo: a.tipo, celula: celula(), digito: digito() };
    case 'apagar':
      if (a.alvo !== 'numero' && a.alvo !== 'anotacoes') throw new AcaoInvalida('Ação inválida.');
      return { tipo: 'apagar', celula: celula(), alvo: a.alvo };
    case 'aplicarDica': {
      const lista = a.eliminar ?? [];
      if (!Array.isArray(lista) || lista.length > 81) throw new AcaoInvalida('Dica inválida.');
      const eliminar = lista.map((e: unknown): Eliminar => {
        const x = (typeof e === 'object' && e !== null ? e : {}) as Record<string, unknown>;
        if (!inteiro(x.celula, 0, 80) || !inteiro(x.mascara, 1, TODOS)) throw new AcaoInvalida('Dica inválida.');
        return { celula: x.celula, mascara: x.mascara };
      });
      return { tipo: 'aplicarDica', celula: celula(), digito: digito(), eliminar };
    }
    case 'marcarErro':
      return { tipo: 'marcarErro', celula: celula() };
    case 'marcarAjuda':
      if (a.errosNaHora !== true) throw new AcaoInvalida('Ação inválida.');
      return { tipo: 'marcarAjuda', errosNaHora: true };
  }
  const simples = SEM_DADOS.find((t) => t === a.tipo);
  if (!simples) throw new AcaoInvalida('Ação inválida.');
  return { tipo: simples };
}

export const regrasDoSudoku = definirRegras<EstadoDoSudoku, AcaoDoSudoku, EstadoDoSudoku>({
  inicial: estadoVazio,
  lerAcao,
  aplicar: aplicarAcao,
  // Sem segredo entre jogadores: a visão é o próprio estado.
  visao: (estado) => estado,
});

/* ------------------------------------------------------------------ Save (design 7.5) */

/** Um passo que já teve dica e o degrau a que chegou. */
export interface DicaVista {
  degrau: 1 | 2 | 3;
  chave: string;
}

/** Quantos passos com dica a tela lembra (os mais recentes). */
export const DICAS_LEMBRADAS = 30;

/** Guarda o degrau a que o passo chegou: ele vai para o fim, e as mais antigas saem. */
export function lembrarDica(vistas: readonly DicaVista[], vista: DicaVista): DicaVista[] {
  return [...vistas.filter((v) => v.chave !== vista.chave), vista].slice(-DICAS_LEMBRADAS);
}

/**
 * O que a tela guarda junto, fora das regras e do desfazer. A dica volta pela chave do passo
 * (chaveDaDica): ela é recalculada do tabuleiro, e o mesmo passo volta ao mesmo degrau sem
 * contar de novo, mesmo depois de outra dica no meio (a de um erro, por exemplo).
 */
export interface TelaSalva {
  lapis: boolean;
  /** Os passos que já tiveram dica, o mais recente no fim. */
  dicas: readonly DicaVista[];
}

export interface EspacoSalvo {
  estado: EstadoDoSudoku;
  tela: TelaSalva;
}

export interface SaveDoSudoku {
  v: typeof VERSAO_DO_SAVE;
  /** A mais recente: o "Continuar" e o resumo do catálogo. */
  ativa: Origem;
  livre?: EspacoSalvo;
  diario?: EspacoSalvo;
}

export const TELA_PADRAO: TelaSalva = { lapis: false, dicas: [] };

const ORIGENS: readonly Origem[] = ['livre', 'diario'];
const FORMATO_DA_GRADE = /^[1-9.]{81}$/;
const MAX_CELULA = montarCelula(0, TODOS);

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const finito = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const listaDe = (x: unknown, min: number, max: number) => Array.isArray(x) && x.every((n) => inteiro(n, min, max));
const semRepetir = (x: number[]) => new Set(x).size === x.length;

/** Pistas e solução em texto, a solução completa, as pistas dentro dela e solução única. */
function puzzleCoerente(pistas: unknown, solucao: unknown): boolean {
  if (typeof pistas !== 'string' || typeof solucao !== 'string') return false;
  if (!FORMATO_DA_GRADE.test(pistas) || !/^[1-9]{81}$/.test(solucao)) return false;
  for (let i = 0; i < 81; i++) if (pistas[i] !== '.' && pistas[i] !== solucao[i]) return false;
  return estaCompleta(lerGrade(solucao)) && contarSolucoes(lerGrade(pistas)) === 1;
}

/** Uma célula guardada é válida: valor 0–9, nada além dos 13 bits, número sem anotações. */
function celulaValida(c: unknown): c is number {
  return inteiro(c, 0, MAX_CELULA) && valorDe(c) <= 9 && !(valorDe(c) && notasDe(c));
}

/** Trincas bem formadas e que nunca tocam uma pista (senão o desfazer mudaria a pista). */
function jogadasValidas(x: unknown, pistas: string): x is number[][] {
  if (!Array.isArray(x) || x.length > TRAVA_DO_DESFAZER) return false;
  return x.every(
    (t) =>
      Array.isArray(t) &&
      t.length >= 3 &&
      t.length % 3 === 0 &&
      t.every((n, k) => (k % 3 === 0 ? inteiro(n, 0, 80) && pistas[n] === '.' : celulaValida(n))),
  );
}

/** Confere um estado guardado (invariantes do design 7.4). */
export function lerEstado(dados: unknown, origem: Origem): EstadoDoSudoku | null {
  if (!ehObjeto(dados)) return null;
  const e = dados;
  if (e.v !== VERSAO || e.origem !== origem || !inteiro(e.algoritmo, 1, Number.MAX_SAFE_INTEGER)) return null;
  if (typeof e.id !== 'string' || !e.id.startsWith(origem === 'diario' ? 'd:' : 'l:')) return null;
  if (!inteiro(e.nivel, 1, 5) || !inteiro(e.semente, 0, 0xffffffff)) return null;
  if (!puzzleCoerente(e.pistas, e.solucao)) return null;
  const pistas = e.pistas as string;
  if (!Array.isArray(e.celulas) || e.celulas.length !== 81 || !e.celulas.every(celulaValida)) return null;
  // Pista nunca muda.
  for (let i = 0; i < 81; i++) if (pistas[i] !== '.' && e.celulas[i] !== Number(pistas[i])) return null;
  if (!jogadasValidas(e.desfazer, pistas) || !jogadasValidas(e.refazer, pistas)) return null;
  const t = e.tempo;
  if (!ehObjeto(t) || !finito(t.acumulado) || t.acumulado < 0 || !(t.desde === null || finito(t.desde))) return null;
  const a = e.ajudas;
  if (!ehObjeto(a) || !inteiro(a.dicas, 0, Number.MAX_SAFE_INTEGER) || !inteiro(a.verificou, 0, Number.MAX_SAFE_INTEGER)) return null;
  if (typeof a.preencheu !== 'boolean' || typeof a.errosNaHora !== 'boolean') return null;
  if (!listaDe(e.caixas, 0, 8) || !semRepetir(e.caixas as number[])) return null;
  if (!listaDe(e.marcados, 0, 80) || !listaDe(e.revelados, 0, 80)) return null;
  const f = e.fim;
  if (f !== null) {
    if (!ehObjeto(f) || (f.tipo !== 'resolvida' && f.tipo !== 'desistiu') || !finito(f.em) || !finito(f.tempo)) return null;
    if (f.viuSolucao !== undefined && f.viuSolucao !== true) return null;
  }
  return dados as unknown as EstadoDoSudoku;
}

function lerTela(dados: unknown): TelaSalva {
  if (!ehObjeto(dados) || typeof dados.lapis !== 'boolean') return TELA_PADRAO;
  const lista = Array.isArray(dados.dicas) ? dados.dicas.slice(-DICAS_LEMBRADAS) : [];
  const dicas = lista.flatMap((d: unknown): DicaVista[] =>
    ehObjeto(d) && inteiro(d.degrau, 1, 3) && typeof d.chave === 'string' && d.chave.length <= 40 ? [{ degrau: d.degrau as 1 | 2 | 3, chave: d.chave }] : [],
  );
  return { lapis: dados.lapis, dicas };
}

export interface LeituraDoSave {
  save: SaveDoSudoku | null;
  /** Alguma partida estava estragada e foi descartada (aviso de [1]). */
  descartou: boolean;
}

/** Lê o save: descarta só a partida estragada; a tela estragada volta ao padrão. */
export function lerSave(dados: unknown): LeituraDoSave {
  if (dados === null || dados === undefined) return { save: null, descartou: false };
  if (!ehObjeto(dados) || dados.v !== VERSAO_DO_SAVE) return { save: null, descartou: true };
  const save: SaveDoSudoku = { v: VERSAO_DO_SAVE, ativa: 'livre' };
  let descartou = false;
  for (const origem of ORIGENS) {
    const espaco = dados[origem];
    if (espaco === undefined) continue;
    const estado = ehObjeto(espaco) ? lerEstado(espaco.estado, origem) : null;
    if (estado && ehObjeto(espaco)) save[origem] = { estado, tela: lerTela(espaco.tela) };
    else descartou = true;
  }
  const preferida = dados.ativa === 'diario' ? 'diario' : 'livre';
  const ativa = save[preferida] ? preferida : ORIGENS.find((o) => save[o]);
  if (!ativa) return { save: null, descartou };
  return { save: { ...save, ativa }, descartou };
}

function pausarEspaco(espaco: EspacoSalvo | undefined, agora: number): EspacoSalvo | undefined {
  if (!espaco || espaco.estado.tempo.desde === null) return espaco;
  return { ...espaco, estado: { ...espaco.estado, tempo: parar(espaco.estado.tempo, agora) } };
}

/**
 * Guarda a partida no seu espaço e a torna a ativa. Só um relógio corre: a outra é pausada
 * em `agora`.
 */
export function guardarPartida(save: SaveDoSudoku | null, espaco: EspacoSalvo, agora: number): SaveDoSudoku {
  const origem = espaco.estado.origem;
  const outra: Origem = origem === 'livre' ? 'diario' : 'livre';
  const novo: SaveDoSudoku = { v: VERSAO_DO_SAVE, ativa: origem, [origem]: espaco };
  const pausada = pausarEspaco(save?.[outra], agora);
  if (pausada) novo[outra] = pausada;
  return novo;
}

/** Tira a partida que acabou. Sobrou a outra: ela vira a ativa; nenhuma: null (apagar o save). */
export function tirarPartida(save: SaveDoSudoku, origem: Origem): SaveDoSudoku | null {
  const outra: Origem = origem === 'livre' ? 'diario' : 'livre';
  const resto = save[outra];
  return resto ? { v: VERSAO_DO_SAVE, ativa: outra, [outra]: resto } : null;
}

/**
 * Ao reabrir o app: o relógio que estava correndo para no instante do último save (o tempo
 * entre o save e o fechamento se perde; truque do Papelito).
 */
export function pausarAoAbrir(save: SaveDoSudoku, salvoEm: number): SaveDoSudoku {
  const novo: SaveDoSudoku = { ...save };
  for (const origem of ORIGENS) {
    const espaco = pausarEspaco(save[origem], salvoEm);
    if (espaco) novo[origem] = espaco;
  }
  return novo;
}
