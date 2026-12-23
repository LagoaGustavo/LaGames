/**
 * Estatísticas do Connect neste aparelho, fora do save.
 *
 * - Por tamanho e nível: prontos, prontos sem dica e o melhor tempo, que conta SÓ partidas sem dica.
 * - Por dia: o desafio feito, com a própria fase, para a miniatura do quintal não mudar se o gerador
 *   for atualizado. O primeiro registro de um dia fica; jogar de novo não o troca.
 * - Registro idempotente pelo id: recarregar ou reabrir nunca conta a mesma partida duas vezes.
 * - Nada que pune: sem partidas abandonadas, sem sequência de dias.
 */
import { ehData } from './motor/desafio';
import { TAMANHOS, decodificar, type Tamanho } from './motor/geometria';
import { NIVEIS, niveisDe, type Nivel } from './motor/niveis';
import type { EstadoDoConnect } from './regras';

export const CHAVE_DAS_ESTATISTICAS = 'lagames:connect:estatisticas';
/** Ids já contados que a lista lembra. Os dias não dependem dela: ficam guardados para sempre. */
export const IDS_GUARDADOS = 200;

export interface DaFase {
  prontos: number;
  semDica: number;
  /** Melhor tempo sem dica (ms); null: nenhum ainda. */
  melhor: number | null;
  /** O id da partida dona do melhor tempo. */
  recordeDe: string | null;
}

export interface DoDia {
  data: string;
  n: Tamanho;
  nivel: Nivel;
  fase: string;
  tempo: number;
  dicas: number;
}

export interface Estatisticas {
  v: 1;
  /** Pela chave "tamanho-nível" (use `daFase`). */
  fases: Readonly<Record<string, DaFase>>;
  /** Pela data 'AAAA-MM-DD'. */
  dias: Readonly<Record<string, DoDia>>;
  contadas: readonly string[];
}

const SEM_PARTIDAS: DaFase = { prontos: 0, semDica: 0, melhor: null, recordeDe: null };
const chaveDa = (n: Tamanho, nivel: Nivel) => `${n}-${nivel}`;

export function estatisticasVazias(): Estatisticas {
  return { v: 1, fases: {}, dias: {}, contadas: [] };
}

export function daFase(est: Estatisticas, n: Tamanho, nivel: Nivel): DaFase {
  return est.fases[chaveDa(n, nivel)] ?? SEM_PARTIDAS;
}

/* ------------------------------------------------------------------ Registrar */

/** Conta a partida pronta. Devolve o mesmo objeto se nada mudou: quem chama só grava quando muda. */
export function registrarFim(est: Estatisticas, e: EstadoDoConnect): Estatisticas {
  if (!e.fim) return est;
  const { tempo } = e.fim;
  const { data, n, nivel, fase, dicas } = e;
  const diaJaFeito = data !== null && est.dias[data] !== undefined;
  let novo = est;
  if (data !== null && !diaJaFeito) novo = { ...novo, dias: { ...est.dias, [data]: { data, n, nivel, fase, tempo, dicas } } };
  if (diaJaFeito || est.contadas.includes(e.id)) return novo;

  const antes = daFase(est, n, nivel);
  const semDica = dicas === 0;
  const recorde = semDica && (antes.melhor === null || tempo < antes.melhor);
  const depois: DaFase = {
    prontos: antes.prontos + 1,
    semDica: antes.semDica + (semDica ? 1 : 0),
    melhor: recorde ? tempo : antes.melhor,
    recordeDe: recorde ? e.id : antes.recordeDe,
  };
  return {
    ...novo,
    fases: { ...est.fases, [chaveDa(n, nivel)]: depois },
    contadas: [...est.contadas, e.id].slice(-IDS_GUARDADOS),
  };
}

/**
 * O melhor tempo desta fase é o desta partida (chamar depois de `registrarFim`). Vale também para o
 * primeiro tempo sem dica. O tempo entra na conta porque refazer um dia repete o id.
 */
export function bateuRecorde(est: Estatisticas, e: EstadoDoConnect): boolean {
  const { melhor, recordeDe } = daFase(est, e.n, e.nivel);
  return e.fim !== null && e.dicas === 0 && recordeDe === e.id && melhor === e.fim.tempo;
}

/* ------------------------------------------------------------------ Guardar */

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const naoNegativo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const contagem = (x: unknown): x is number => naoNegativo(x) && Number.isInteger(x);

function lerDaFase(x: unknown): DaFase | null {
  if (!ehObjeto(x) || !contagem(x.prontos) || !contagem(x.semDica) || x.semDica > x.prontos) return null;
  const melhor = naoNegativo(x.melhor) ? x.melhor : null;
  const recordeDe = melhor !== null && typeof x.recordeDe === 'string' ? x.recordeDe : null;
  return { prontos: x.prontos, semDica: x.semDica, melhor, recordeDe };
}

function lerDia(x: unknown, data: string): DoDia | null {
  if (!ehData(data) || !ehObjeto(x) || x.data !== data) return null;
  const n = decodificar(x.fase)?.n;
  if (n === undefined || n !== x.n || !NIVEIS.includes(x.nivel as Nivel)) return null;
  if (!naoNegativo(x.tempo) || !contagem(x.dicas)) return null;
  return { data, n, nivel: x.nivel as Nivel, fase: x.fase as string, tempo: x.tempo, dicas: x.dicas };
}

/** Lê o texto guardado; o que estiver estragado sai, o resto é aproveitado. */
export function interpretarEstatisticas(texto: string | null): Estatisticas {
  let x: unknown;
  try {
    x = JSON.parse(texto ?? 'null');
  } catch {
    return estatisticasVazias();
  }
  if (!ehObjeto(x) || x.v !== 1) return estatisticasVazias();

  const fases: Record<string, DaFase> = {};
  const guardadas = ehObjeto(x.fases) ? x.fases : {};
  for (const n of TAMANHOS) {
    for (const nivel of niveisDe(n)) {
      const lida = lerDaFase(guardadas[chaveDa(n, nivel)]);
      if (lida) fases[chaveDa(n, nivel)] = lida;
    }
  }
  const dias: Record<string, DoDia> = {};
  for (const [data, valor] of Object.entries(ehObjeto(x.dias) ? x.dias : {})) {
    const dia = lerDia(valor, data);
    if (dia) dias[data] = dia;
  }
  const contadas = Array.isArray(x.contadas) ? x.contadas.filter((id): id is string => typeof id === 'string').slice(-IDS_GUARDADOS) : [];
  return { v: 1, fases, dias, contadas };
}

export function lerEstatisticas(): Estatisticas {
  try {
    return interpretarEstatisticas(localStorage.getItem(CHAVE_DAS_ESTATISTICAS));
  } catch {
    return estatisticasVazias();
  }
}

/** Guarda neste aparelho. false: cheio ou bloqueado, vale só até fechar. */
export function gravarEstatisticas(est: Estatisticas): boolean {
  try {
    localStorage.setItem(CHAVE_DAS_ESTATISTICAS, JSON.stringify(est));
    return true;
  } catch {
    return false;
  }
}
