/**
 * Preferências do Sudoku neste aparelho, fora do save (design 7.5; aba Config [13], estudo
 * 6.10). Só o que é gosto pessoal vira opção.
 */
import type { ModoDeErros } from './consultas';
import type { Nivel } from './motor/tecnicas';

export type Tema = 'claro' | 'escuro' | 'sistema';
export type Animacoes = 'completas' | 'reduzidas' | 'sistema';
/** Os avisos de primeira vez (design [2] e [5]): cada um aparece uma vez na vida do aparelho. */
export type AvisoDePrimeiraVez = 'segurar' | 'anotacoes' | 'esgotou' | 'impresso';
export const AVISOS: readonly AvisoDePrimeiraVez[] = ['segurar', 'anotacoes', 'esgotou', 'impresso'];

export interface Preferencias {
  /** Destaque da linha, coluna e caixa da casa tocada. */
  cruz: boolean;
  /** Números iguais em negrito (também nas anotações). */
  iguais: boolean;
  /** Mostrar erros: Nunca / Só conflitos / Na hora (padrão: Só conflitos). */
  erros: ModoDeErros;
  cronometro: boolean;
  tema: Tema;
  numerosMaiores: boolean;
  som: boolean;
  vibracao: boolean;
  animacoes: Animacoes;
  /** Já viu o "Como jogar" (não é opção da Config). */
  veterano: boolean;
  /** O último nível jogado: o selo "último" de [3] (não é opção da Config). */
  ultimoNivel: Nivel | null;
  /** Os avisos de primeira vez que já apareceram (não é opção da Config). */
  avisos: readonly AvisoDePrimeiraVez[];
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  cruz: true,
  iguais: true,
  erros: 'conflitos',
  cronometro: true,
  tema: 'sistema',
  numerosMaiores: false,
  som: true,
  vibracao: true,
  animacoes: 'sistema',
  veterano: false,
  ultimoNivel: null,
  avisos: [],
};

export const CHAVE_DAS_PREFERENCIAS = 'lagames:sudoku:preferencias';

const MODOS: readonly ModoDeErros[] = ['nunca', 'conflitos', 'naHora'];
const TEMAS: readonly Tema[] = ['claro', 'escuro', 'sistema'];
const ANIMACOES: readonly Animacoes[] = ['completas', 'reduzidas', 'sistema'];
const CHAVES_SIM_NAO = ['cruz', 'iguais', 'cronometro', 'numerosMaiores', 'som', 'vibracao', 'veterano'] as const;

/** Lê o texto guardado: o que faltar ou vier estragado volta ao padrão, campo a campo. */
export function interpretarPreferencias(texto: string | null): Preferencias {
  let p: unknown;
  try {
    p = JSON.parse(texto ?? 'null');
  } catch {
    return PREFERENCIAS_PADRAO;
  }
  if (!p || typeof p !== 'object' || Array.isArray(p)) return PREFERENCIAS_PADRAO;
  const g = p as Record<string, unknown>;
  const escolha = <T>(valor: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(valor as T) ? (valor as T) : padrao);
  const lidas: Preferencias = {
    ...PREFERENCIAS_PADRAO,
    erros: escolha(g.erros, MODOS, PREFERENCIAS_PADRAO.erros),
    tema: escolha(g.tema, TEMAS, PREFERENCIAS_PADRAO.tema),
    animacoes: escolha(g.animacoes, ANIMACOES, PREFERENCIAS_PADRAO.animacoes),
    ultimoNivel: escolha(g.ultimoNivel, [1, 2, 3, 4, 5] as const, null),
    avisos: Array.isArray(g.avisos) ? AVISOS.filter((a) => (g.avisos as unknown[]).includes(a)) : [],
  };
  for (const chave of CHAVES_SIM_NAO) {
    const valor = g[chave];
    if (typeof valor === 'boolean') lidas[chave] = valor;
  }
  return lidas;
}

/** "Voltar ao padrão" da Config: as opções voltam; o que não é opção fica. */
export function voltarAoPadrao(p: Preferencias): Preferencias {
  return { ...PREFERENCIAS_PADRAO, veterano: p.veterano, ultimoNivel: p.ultimoNivel, avisos: p.avisos };
}

export function lerPreferencias(): Preferencias {
  try {
    return interpretarPreferencias(localStorage.getItem(CHAVE_DAS_PREFERENCIAS));
  } catch {
    return PREFERENCIAS_PADRAO;
  }
}

/** Guarda neste aparelho (armazenamento cheio ou bloqueado: vale só até fechar). */
export function gravarPreferencias(p: Preferencias): void {
  try {
    localStorage.setItem(CHAVE_DAS_PREFERENCIAS, JSON.stringify(p));
  } catch {
    // sem onde guardar
  }
}

/** Marca o aviso como visto (o mesmo objeto, se já estava). */
export function comAviso(p: Preferencias, aviso: AvisoDePrimeiraVez): Preferencias {
  return p.avisos.includes(aviso) ? p : { ...p, avisos: [...p.avisos, aviso] };
}

/** O tema de verdade: "Igual ao celular" segue o sistema. */
export function temaEfetivo(p: Preferencias, sistemaEscuro: boolean): 'claro' | 'escuro' {
  return p.tema === 'sistema' ? (sistemaEscuro ? 'escuro' : 'claro') : p.tema;
}

/** Movimento reduzido: "Reduzidas" na Config, ou "Igual ao celular" com o sistema pedindo (5.5). */
export function movimentoReduzido(p: Preferencias, sistemaReduz: boolean): boolean {
  return p.animacoes === 'reduzidas' || (p.animacoes === 'sistema' && sistemaReduz);
}
