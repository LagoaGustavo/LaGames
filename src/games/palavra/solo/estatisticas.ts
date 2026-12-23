/**
 * Os números deste celular e o que já foi jogado, fora do save (docs/fase-6-palavra.md, seção 3).
 *
 * - O resultado de cada dia mora aqui: apagar o save não deixa jogar o dia de novo.
 * - Cada partida conta uma vez só, pelo id: recarregar ou reabrir nunca conta de novo.
 * - Nada que pune: sem sequência de dias, sem média, sem ranking. A corrida não entra.
 */
import { TENTATIVAS } from '../motor/dicas';
import { LIVRES } from '../palavras/secretas';
import { lerPartida, tipoDaPartida, type Partida } from './regras';

export const CHAVE_DAS_ESTATISTICAS = 'lagames:palavra:estatisticas';
/** Quantos dias terminados e quantos ids de partidas livres se lembram (os mais recentes). */
export const DIAS_GUARDADOS = 60;
export const IDS_GUARDADOS = 60;

export interface Numeros {
  /** Acertos na 1ª, na 2ª... na 6ª tentativa. */
  acertosEm: readonly number[];
  naoDeu: number;
  /** Em que tentativa (1 a 6) foi o último acerto: a barra azul. */
  ultimoAcerto: number | null;
}

export interface Estatisticas {
  v: 1;
  dia: Numeros;
  livre: Numeros;
  /** As partidas do dia que terminaram, da mais antiga à mais nova: a grade reabre só para ver. */
  dias: readonly Partida[];
  /** As palavras livres que já saíram; quando todas saem, recomeça. */
  jogadas: readonly string[];
  /** Os ids das partidas livres já contadas. */
  contadas: readonly string[];
}

const SEM_NUMEROS: Numeros = { acertosEm: new Array<number>(TENTATIVAS).fill(0), naoDeu: 0, ultimoAcerto: null };

export const SEM_ESTATISTICAS: Estatisticas = { v: 1, dia: SEM_NUMEROS, livre: SEM_NUMEROS, dias: [], jogadas: [], contadas: [] };

/* ------------------------------------------------------------------ Registrar */

/** A partida já entrou na conta: a do dia pela data, a livre pelo id. */
export function jaContou(est: Estatisticas, { id, data }: Partida): boolean {
  return data === undefined ? est.contadas.includes(id) : resultadoDoDia(est, data) !== null;
}

/** Conta o fim de uma partida. Já contada, ou ainda no meio: devolve o mesmo objeto. */
export function registrarFim(est: Estatisticas, partida: Partida): Estatisticas {
  if (!partida.fim || jaContou(est, partida)) return est;
  const tipo = tipoDaPartida(partida);
  const novo = { ...est, [tipo]: somar(est[tipo], partida) };
  if (tipo === 'dia') return { ...novo, dias: emOrdem([...est.dias, partida]) };
  return { ...novo, jogadas: comJogada(est.jogadas, partida.secreta), contadas: [...est.contadas, partida.id].slice(-IDS_GUARDADOS) };
}

function somar(n: Numeros, { fim, palpites }: Partida): Numeros {
  if (fim === 'naoDeu') return { ...n, naoDeu: n.naoDeu + 1 };
  const vez = palpites.length;
  return { ...n, acertosEm: n.acertosEm.map((q, i) => (i === vez - 1 ? q + 1 : q)), ultimoAcerto: vez };
}

function emOrdem(dias: readonly Partida[]): Partida[] {
  return [...dias].sort((a, b) => (a.id < b.id ? -1 : 1)).slice(-DIAS_GUARDADOS);
}

/** Saíram todas: recomeça, menos a última, para ela não voltar em seguida. */
function comJogada(jogadas: readonly string[], palavra: string): readonly string[] {
  const novas = [...new Set([...jogadas, palavra])];
  const fora = new Set(novas);
  return LIVRES.every((p) => fora.has(p)) ? [palavra] : novas;
}

/** "Apagar os números deste celular?": os dias jogados e as palavras que já saíram ficam. */
export function apagarNumeros(est: Estatisticas): Estatisticas {
  return { ...est, dia: SEM_NUMEROS, livre: SEM_NUMEROS };
}

/* ------------------------------------------------------------------ Consultas */

/** A partida terminada daquele dia, ou null. */
export function resultadoDoDia(est: Estatisticas, data: string): Partida | null {
  return est.dias.find((p) => p.data === data) ?? null;
}

export const acertosDe = (n: Numeros): number => n.acertosEm.reduce((soma, q) => soma + q, 0);
export const palavrasDe = (n: Numeros): number => acertosDe(n) + n.naoDeu;

/* ------------------------------------------------------------------ Guardar */

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const ehConta = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const textos = (x: unknown): string[] => (Array.isArray(x) ? x.filter((t): t is string => typeof t === 'string') : []);

function lerNumeros(x: unknown): Numeros {
  if (!ehObjeto(x) || !Array.isArray(x.acertosEm) || x.acertosEm.length !== TENTATIVAS || !x.acertosEm.every(ehConta) || !ehConta(x.naoDeu)) return SEM_NUMEROS;
  const ultimo = ehConta(x.ultimoAcerto) && x.acertosEm[x.ultimoAcerto - 1] > 0 ? x.ultimoAcerto : null;
  return { acertosEm: x.acertosEm, naoDeu: x.naoDeu, ultimoAcerto: ultimo };
}

/** Lê o texto guardado, parte por parte: a estragada volta ao zero, e o resto se aproveita. */
export function interpretarEstatisticas(texto: string | null): Estatisticas {
  let x: unknown;
  try {
    x = JSON.parse(texto ?? 'null');
  } catch {
    return SEM_ESTATISTICAS;
  }
  if (!ehObjeto(x) || x.v !== 1) return SEM_ESTATISTICAS;
  const dias = (Array.isArray(x.dias) ? x.dias : []).map(lerPartida).filter((p): p is Partida => Boolean(p?.fim && p.data));
  return {
    v: 1,
    dia: lerNumeros(x.dia),
    livre: lerNumeros(x.livre),
    dias: emOrdem(dias),
    jogadas: textos(x.jogadas),
    contadas: textos(x.contadas).slice(-IDS_GUARDADOS),
  };
}

export function lerEstatisticas(): Estatisticas {
  try {
    return interpretarEstatisticas(localStorage.getItem(CHAVE_DAS_ESTATISTICAS));
  } catch {
    return SEM_ESTATISTICAS;
  }
}

/** Guarda neste aparelho. `false`: armazenamento cheio ou bloqueado, vale só até fechar. */
export function gravarEstatisticas(est: Estatisticas): boolean {
  try {
    localStorage.setItem(CHAVE_DAS_ESTATISTICAS, JSON.stringify(est));
    return true;
  } catch {
    return false;
  }
}
