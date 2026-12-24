/** Os três totais e os desafios feitos (design 9.1). Fora do save: não some ao trocar de partida. */
import { ehData } from './motor/desafio';
import { codificarGrade, decodificarGrade } from './motor/grade';
import { ehExtra, listaDe, type Partida } from './regras';

export interface DiaFeito {
  /** A grade em poucas letras (motor/grade.ts). */
  grade: string;
  extras: readonly string[];
  dicas: number;
}

export interface Historico {
  v: 1;
  cirandas: number;
  palavras: number;
  extras: number;
  dias: Readonly<Record<string, DiaFeito>>;
  /** As últimas partidas livres somadas: a mesma nunca soma duas vezes. */
  contadas: readonly string[];
}

export const HISTORICO_VAZIO: Historico = { v: 1, cirandas: 0, palavras: 0, extras: 0, dias: {}, contadas: [] };
export const CHAVE_DO_HISTORICO = 'lagames:cruzadinha:historico';
const CONTADAS = 50;

/** Soma uma partida pronta. Devolve o mesmo objeto se ela já contou, ou se o dia já estava feito. */
export function registrar(h: Historico, p: Partida): Historico {
  if (!p.pronta || (p.data ? h.dias[p.data] : h.contadas.includes(p.id))) return h;
  return {
    v: 1,
    cirandas: h.cirandas + 1,
    palavras: h.palavras + p.quantas,
    extras: h.extras + p.extras.length,
    dias: p.data ? { ...h.dias, [p.data]: { grade: codificarGrade(p.grade), extras: p.extras, dicas: p.dicas } } : h.dias,
    contadas: p.data ? h.contadas : [...h.contadas, p.id].slice(-CONTADAS),
  };
}

/** Lê o texto guardado; o que vier estragado some sozinho, e o resto fica. */
export function interpretarHistorico(texto: string | null): Historico {
  let lido: unknown;
  try {
    lido = JSON.parse(texto ?? 'null');
  } catch {
    return HISTORICO_VAZIO;
  }
  if (typeof lido !== 'object' || lido === null) return HISTORICO_VAZIO;
  const g = lido as Record<string, unknown>;
  const total = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  const dias: Record<string, DiaFeito> = {};
  for (const [data, valor] of Object.entries(typeof g.dias === 'object' && g.dias ? g.dias : {})) {
    const d = valor as Partial<Record<keyof DiaFeito, unknown>> | null;
    if (!ehData(data) || !d || !decodificarGrade(d.grade)) continue;
    dias[data] = { grade: d.grade as string, extras: listaDe(d.extras, ehExtra) ? d.extras : [], dicas: total(d.dicas) };
  }
  const contadas = Array.isArray(g.contadas) ? g.contadas.filter((c): c is string => typeof c === 'string').slice(-CONTADAS) : [];
  return { v: 1, cirandas: total(g.cirandas), palavras: total(g.palavras), extras: total(g.extras), dias, contadas };
}

export function lerHistorico(): Historico {
  try {
    return interpretarHistorico(localStorage.getItem(CHAVE_DO_HISTORICO));
  } catch {
    return HISTORICO_VAZIO;
  }
}

/** Devolve se deu para guardar (armazenamento cheio ou bloqueado: vale só até fechar). */
export function gravarHistorico(h: Historico): boolean {
  try {
    localStorage.setItem(CHAVE_DO_HISTORICO, JSON.stringify(h));
    return true;
  } catch {
    return false;
  }
}
