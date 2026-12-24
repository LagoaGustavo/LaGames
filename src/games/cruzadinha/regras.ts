/**
 * As regras de uma partida: estado + ação → estado novo + o que aconteceu. Puro: não conhece tela,
 * relógio nem acaso. Também lê e confere o que ficou guardado no celular.
 */
import { LETRAS, MENOS_PALAVRAS, maisPalavras, type Letras } from './motor/acervo';
import { ehData, type Desafio } from './motor/desafio';
import { casasDe, gradeValida, todasAsCasas, type Grade, type PalavraNaGrade } from './motor/grade';
import { cabe, chave } from './motor/letras';
import type { Livre } from './motor/livre';
import type { Achado } from './palavras';

export type Tipo = 'livre' | 'dia';

export interface Partida {
  v: 1;
  id: string;
  tipo: Tipo;
  /** O dia do desafio; null no jogo livre. */
  data: string | null;
  letras: Letras;
  quantas: number;
  grade: Grade;
  /** A ordem atual das letras na roda, a partir do alto. */
  ordem: string;
  /** As palavras prontas, na ordem em que ficaram prontas. */
  achadas: readonly string[];
  /** As casas abertas por dica. */
  abertas: readonly number[];
  /** As extras achadas, como aparecem: "rap", "avó/avô". */
  extras: readonly string[];
  dicas: number;
  pronta: boolean;
}

export type Acao = { tipo: 'enviar'; k: string } | { tipo: 'dica'; casa: number } | { tipo: 'misturar'; ordem: string };

export type Efeito =
  | { tipo: 'nada' }
  | { tipo: 'curta' }
  | { tipo: 'calada' }
  | { tipo: 'desconhecida'; k: string }
  /** `junto`: outras palavras que esta fechou nos cruzamentos. */
  | { tipo: 'acerto'; palavra: PalavraNaGrade; junto: readonly string[]; fim: boolean }
  | { tipo: 'repetida'; palavra: PalavraNaGrade }
  | { tipo: 'extra'; mostra: string }
  | { tipo: 'extraRepetida'; mostra: string }
  | { tipo: 'dica'; casa: number; letra: string; junto: readonly string[]; fim: boolean }
  | { tipo: 'misturou' };

const comum = { v: 1, achadas: [], abertas: [], extras: [], dicas: 0, pronta: false } as const;

export function novaDoDia(d: Desafio, id: string): Partida {
  return { ...comum, id, tipo: 'dia', data: d.data, letras: d.letras, quantas: d.quantas, grade: d.grade, ordem: d.ordem };
}

export function novaLivre(l: Livre, id: string): Partida {
  return { ...comum, id, tipo: 'livre', data: null, letras: l.letras, quantas: l.quantas, grade: l.grade, ordem: l.ordem };
}

/** As casas com letra à vista: as das palavras prontas e as das dicas. */
export function casasCheias(p: Partida): ReadonlySet<number> {
  const cheias = new Set(p.abertas);
  for (const w of p.grade.palavras) if (p.achadas.includes(w.p)) for (const c of casasDe(p.grade, w)) cheias.add(c.i);
  return cheias;
}

/** Já tem algo feito? Só então vale guardar e oferecer Continuar. */
export const mexida = (p: Partida): boolean => p.achadas.length + p.extras.length + p.dicas > 0;

/** Palavra com todas as casas cheias, por cruzamento ou dica, também está pronta. */
function completar(p: Partida): { partida: Partida; junto: string[]; fim: boolean } {
  const cheias = casasCheias(p);
  const junto = p.grade.palavras.filter((w) => !p.achadas.includes(w.p) && casasDe(p.grade, w).every((c) => cheias.has(c.i))).map((w) => w.p);
  const achadas = [...p.achadas, ...junto];
  const fim = achadas.length === p.quantas;
  return { partida: { ...p, achadas, pronta: fim }, junto, fim };
}

export function aplicar(p: Partida, a: Acao, procurar: (k: string) => Achado): { partida: Partida; efeito: Efeito } {
  const nada = { partida: p, efeito: { tipo: 'nada' } } as const;
  if (p.pronta) return nada;

  if (a.tipo === 'misturar') return { partida: { ...p, ordem: a.ordem }, efeito: { tipo: 'misturou' } };

  if (a.tipo === 'dica') {
    const casa = todasAsCasas(p.grade).find((c) => c.i === a.casa);
    if (!casa || casasCheias(p).has(a.casa)) return nada;
    const { partida, junto, fim } = completar({ ...p, abertas: [...p.abertas, a.casa], dicas: p.dicas + 1 });
    return { partida, efeito: { tipo: 'dica', casa: a.casa, letra: casa.letra, junto, fim } };
  }

  const { k } = a;
  if (!k) return nada;
  if (k.length < 3) return { partida: p, efeito: { tipo: 'curta' } };
  const palavra = p.grade.palavras.find((w) => chave(w.p) === k);
  if (palavra) {
    if (p.achadas.includes(palavra.p)) return { partida: p, efeito: { tipo: 'repetida', palavra } };
    const { partida, junto, fim } = completar({ ...p, achadas: [...p.achadas, palavra.p] });
    return { partida, efeito: { tipo: 'acerto', palavra, junto, fim } };
  }
  const achado = procurar(k);
  if (achado.tipo === 'nada') return { partida: p, efeito: { tipo: 'desconhecida', k } };
  if (achado.tipo === 'calada') return { partida: p, efeito: { tipo: 'calada' } };
  const { mostra } = achado;
  if (p.extras.some((e) => chave(e.split('/')[0]) === k)) return { partida: p, efeito: { tipo: 'extraRepetida', mostra } };
  return { partida: { ...p, extras: [...p.extras, mostra] }, efeito: { tipo: 'extra', mostra } };
}

/* ------------------------------------------------------------------ O que fica guardado */

/** Uma livre e uma de desafio, e qual foi a última jogada. */
export interface Guardado {
  v: 1;
  ativa: Tipo;
  livre?: Partida;
  dia?: Partida;
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehInteiro = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const EXTRA = /^\p{Ll}{3,7}(\/\p{Ll}{3,7})?$/u;
export const listaDe = <T>(v: unknown, serve: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(serve) && new Set(v).size === v.length;
export const ehExtra = (v: unknown): v is string => typeof v === 'string' && EXTRA.test(v);

function lerGrade(v: unknown): Grade | null {
  if (!ehObjeto(v) || !ehInteiro(v.colunas, 1, 20) || !ehInteiro(v.linhas, 1, 20) || !Array.isArray(v.palavras)) return null;
  const palavras: PalavraNaGrade[] = [];
  for (const w of v.palavras as unknown[]) {
    if (!ehObjeto(w) || typeof w.p !== 'string' || !/^\p{Ll}{3,7}$/u.test(w.p) || !ehInteiro(w.x, 0, 19) || !ehInteiro(w.y, 0, 19) || typeof w.v !== 'boolean') return null;
    palavras.push({ p: w.p, x: w.x, y: w.y, v: w.v });
  }
  const grade = { colunas: v.colunas, linhas: v.linhas, palavras };
  return gradeValida(grade) ? grade : null;
}

/** Uma partida guardada, conferida campo a campo; null se algo não bate. */
export function lerPartida(v: unknown, tipo: Tipo): Partida | null {
  if (!ehObjeto(v) || v.v !== 1 || v.tipo !== tipo || typeof v.id !== 'string') return null;
  const { id, data, ordem, dicas, quantas } = v;
  const letras = LETRAS.find((n) => n === v.letras);
  const grade = lerGrade(v.grade);
  if (!letras || !grade || !ehInteiro(quantas, MENOS_PALAVRAS, maisPalavras(letras)) || grade.palavras.length !== quantas) return null;
  if (tipo === 'dia' ? !ehData(data) : data !== null) return null;
  if (typeof ordem !== 'string' || !/^[a-z]+$/.test(ordem) || ordem.length !== letras) return null;
  if (grade.palavras.some((w) => !cabe(chave(w.p), ordem))) return null;
  const ehPalavra = (x: unknown): x is string => grade.palavras.some((w) => w.p === x);
  const casas = new Set(todasAsCasas(grade).map((c) => c.i));
  const ehCasa = (x: unknown): x is number => casas.has(x as number);
  if (!listaDe(v.achadas, ehPalavra) || !listaDe(v.abertas, ehCasa) || !listaDe(v.extras, ehExtra)) return null;
  if (!ehInteiro(dicas, v.abertas.length, casas.size)) return null;
  const partida: Partida = { v: 1, id, tipo, data: data as string | null, letras, quantas, grade, ordem, achadas: v.achadas, abertas: v.abertas, extras: v.extras, dicas, pronta: false };
  // Nada feito não se guarda, e a pronta já foi contada: nenhuma das duas volta. As outras seguem de onde pararam.
  return mexida(partida) && !completar(partida).fim ? partida : null;
}

/** O save inteiro. O que não abre é descartado, e a outra partida continua. */
export function lerGuardado(dados: unknown): { guardado: Guardado | null; descartou: boolean } {
  if (dados === null || dados === undefined) return { guardado: null, descartou: false };
  if (!ehObjeto(dados) || dados.v !== 1) return { guardado: null, descartou: true };
  let guardado: Guardado | null = null;
  let descartou = false;
  for (const tipo of ['livre', 'dia'] as const) {
    if (dados[tipo] === undefined) continue;
    const p = lerPartida(dados[tipo], tipo);
    if (p) guardado = { ...(guardado ?? { v: 1 }), ativa: tipo, [tipo]: p };
    else descartou = true;
  }
  if (guardado && (dados.ativa === 'livre' || dados.ativa === 'dia') && guardado[dados.ativa]) guardado = { ...guardado, ativa: dados.ativa };
  return { guardado, descartou };
}

/** Guarda a partida em jogo ao lado da outra. Sem nada feito, fica tudo como estava. */
export function guardar(g: Guardado | null, p: Partida): Guardado | null {
  return mexida(p) ? { ...g, v: 1, ativa: p.tipo, [p.tipo]: p } : g;
}

/** A mesma partida, no mesmo ponto? A ordem da roda não conta. */
export function iguais(a: Partida | undefined, b: Partida | undefined): boolean {
  const ponto = (p: Partida | undefined) => p && JSON.stringify([p.id, p.achadas, p.abertas, p.extras, p.dicas]);
  return ponto(a) === ponto(b);
}

/** Tira esta partida, se é ela que está guardada (outra aba pode ter posto outra); null se não sobrou nenhuma. */
export function tirar(g: Guardado | null, { tipo, id }: Pick<Partida, 'tipo' | 'id'>): Guardado | null {
  if (g && g[tipo]?.id !== id) return g;
  const outra: Tipo = tipo === 'livre' ? 'dia' : 'livre';
  const p = g?.[outra];
  return p ? { v: 1, ativa: outra, [outra]: p } : null;
}
