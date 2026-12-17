/**
 * O roteiro de um toque (docs/jogos/sudoku-design.md, 5.1, 5.2, 5.6 e 5.7): de uma jogada
 * (o estado antes, o depois e a ação), os sons com o seu instante, a vibração (uma só, a mais
 * forte) e as animações do tabuleiro. Puro: quem toca e anima é a Partida.
 *
 * - Prioridade: vitória > erro > recompensa > ação. Conflito nunca celebra.
 * - "Nunca" não celebra no meio nem toca conflito (a falta da onda denunciaria o erro, 12.7).
 * - "Na hora" não celebra unidade nem número com erro marcado.
 * - A jogada final não toca unidade nem dígito: vai direto para "Folha concluída" (5.4).
 * - Desfazer, apagar e refazer não celebram.
 */
import { conflitos, gradeCheiaComErro, oQueCompletou, type ModoDeErros } from './consultas';
import { UNIDADES } from './motor/geometria';
import { notasDe, numerosErrados, valorDe, type AcaoDoSudoku, type EstadoDoSudoku } from './regras';
import type { NomeDoSom } from './som';

export interface SomNoRoteiro {
  nome: NomeDoSom;
  /** Depois do toque (ms). */
  emMs: number;
  digito?: number;
  degrau?: number;
}

/** Uma casa que acende, com o atraso (ms) a partir do começo da onda. */
export interface Acende {
  celula: number;
  atraso: number;
}

export interface Roteiro {
  sons: SomNoRoteiro[];
  /** No máximo uma por toque. */
  vibracao: { padrao: number | number[]; emMs: number } | null;
  /** A casa de onde tudo parte. */
  origem: number | null;
  /** A onda das unidades completas (a casa jogada fica fora: ela é a selecionada). */
  onda: Acende[];
  /** O pulso dos 9 do número completo. */
  pulso: Acende[];
  /** As unidades que celebram (0–26) e o número completo (0 = nenhum): o que o leitor fala. */
  unidades: number[];
  digito: number;
  /** Casas cujas anotações sumiram com a jogada (as vizinhas). */
  notasSairam: number[];
  /** O número da casa foi apagado. */
  numeroSaiu: number | null;
  /** O clarão do desfazer/refazer. */
  clarao: number | null;
  /** A última jogada: "Folha concluída". */
  final: boolean;
}

/** Tempos da seção 5.1 (ms). */
export const SINO_DEPOIS_MS = 40;
export const ENTRE_SINOS_MS = 70;
const DIGITO_DEPOIS_MS = 30;
/** O sino da vitória, a partir do toque (5.4). */
export const SINO_FINAL_MS = 620;
const ARPEJO_MS = 120;

const ATRASO_NA_LINHA_MS = 25;
const ATRASO_NA_CAIXA_MS = 60;
const ATRASO_NO_PULSO_MS = 30;

/** Os padrões de vibração (5.7). */
export const VIBRA: Record<'numero' | 'erro' | 'unidade' | 'digito' | 'unidadeEDigito' | 'vitoria', number | number[]> = {
  numero: 8,
  erro: [12, 50, 12],
  unidade: 15,
  digito: 15,
  unidadeEDigito: [15, 70, 15],
  vitoria: [20, 60, 40],
};

function vazio(origem: number | null = null): Roteiro {
  return { sons: [], vibracao: null, origem, onda: [], pulso: [], unidades: [], digito: 0, notasSairam: [], numeroSaiu: null, clarao: null, final: false };
}

/** O degrau da escada para u unidades completas (1–27): 0 a 9 (5.6). */
export function degrauDaEscada(u: number): number {
  return Math.max(0, Math.min(9, Math.floor(((u - 1) * 10) / 26)));
}

/** Unidades com os 9 e sem repetição. */
export function unidadesCompletas(celulas: readonly number[]): number {
  let n = 0;
  for (const casas of UNIDADES) {
    const vistos = new Set<number>();
    for (const i of casas) {
      const v = valorDe(celulas[i]);
      if (v) vistos.add(v);
    }
    if (vistos.size === 9) n++;
  }
  return n;
}

/** Distância em "anéis" (a maior das duas diferenças). */
export function distancia(a: number, b: number): number {
  return Math.max(Math.abs(Math.floor(a / 9) - Math.floor(b / 9)), Math.abs((a % 9) - (b % 9)));
}

/** A jogada deixou a casa em conflito (ou errada, com "Na hora")? Só o que o modo mostra. */
export function mostraErro(depois: EstadoDoSudoku, celula: number, modo: ModoDeErros): boolean {
  if (modo === 'nunca' || !valorDe(depois.celulas[celula])) return false;
  if (conflitos(depois).has(celula)) return true;
  return modo === 'naHora' && numerosErrados(depois).includes(celula);
}

/** O roteiro de uma ação que já foi aplicada (antes → depois). Nada mudou: roteiro vazio. */
export function roteiroDaJogada(antes: EstadoDoSudoku, depois: EstadoDoSudoku, acao: AcaoDoSudoku, modo: ModoDeErros): Roteiro {
  if (antes === depois || antes.celulas === depois.celulas) return vazio();
  switch (acao.tipo) {
    case 'numero':
    case 'aplicarDica':
      return colocar(antes, depois, acao.celula, modo);
    case 'anotar': {
      const r = vazio(acao.celula);
      const tinha = notasDe(antes.celulas[acao.celula]) & (1 << (acao.digito - 1));
      r.sons.push({ nome: tinha ? 'notaSai' : 'nota', emMs: 0 });
      return r;
    }
    case 'apagar': {
      const r = vazio(acao.celula);
      const numero = valorDe(antes.celulas[acao.celula]) > 0 && !valorDe(depois.celulas[acao.celula]);
      r.sons.push({ nome: numero ? 'borracha' : 'borrachaNotas', emMs: 0 });
      if (numero) r.numeroSaiu = acao.celula;
      else r.notasSairam = [acao.celula];
      return r;
    }
    case 'desfazer':
    case 'refazer':
    case 'voltarAoCerto': {
      const mudou = primeiraMudanca(antes, depois);
      const r = vazio(mudou);
      r.sons.push({ nome: acao.tipo === 'refazer' ? 'refazer' : 'desfazer', emMs: 0 });
      r.clarao = mudou;
      return r;
    }
    case 'preencherAnotacoes': {
      const r = vazio();
      r.sons.push({ nome: 'preencher', emMs: 0 });
      return r;
    }
    default:
      return vazio();
  }
}

function primeiraMudanca(antes: EstadoDoSudoku, depois: EstadoDoSudoku): number | null {
  for (let i = 0; i < 81; i++) if (antes.celulas[i] !== depois.celulas[i]) return i;
  return null;
}

/** As anotações que sumiram das outras casas (a da própria casa vira o número). */
function notasQueSairam(antes: EstadoDoSudoku, depois: EstadoDoSudoku, celula: number): number[] {
  const casas: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (i !== celula && notasDe(antes.celulas[i]) & ~notasDe(depois.celulas[i])) casas.push(i);
  }
  return casas;
}

function colocar(antes: EstadoDoSudoku, depois: EstadoDoSudoku, celula: number, modo: ModoDeErros): Roteiro {
  const r = vazio(celula);
  r.notasSairam = notasQueSairam(antes, depois, celula);

  // Vitória: só o fim (5.4).
  if (depois.fim?.tipo === 'resolvida' && !antes.fim) {
    r.final = true;
    r.sons.push({ nome: 'lapis', emMs: 0 }, { nome: 'vitoria', emMs: ARPEJO_MS });
    r.vibracao = { padrao: VIBRA.vitoria, emMs: SINO_FINAL_MS };
    return r;
  }

  const erro = mostraErro(depois, celula, modo);
  // Grade cheia com erro ([10]): o aviso, em qualquer modo.
  if (gradeCheiaComErro(depois) && !gradeCheiaComErro(antes)) {
    r.sons.push({ nome: erro ? 'conflito' : 'lapis', emMs: 0 }, { nome: 'aviso', emMs: 120 });
    r.vibracao = { padrao: VIBRA.erro, emMs: 0 };
    return r;
  }
  if (erro) {
    r.sons.push({ nome: 'conflito', emMs: 0 });
    r.vibracao = { padrao: VIBRA.erro, emMs: 0 };
    return r;
  }

  r.sons.push({ nome: 'lapis', emMs: 0 });
  r.vibracao = { padrao: VIBRA.numero, emMs: 0 };
  if (modo === 'nunca') return r;

  const completou = oQueCompletou(antes, depois, celula);
  const marcados = new Set(depois.marcados);
  const celebra = completou.unidades.filter(
    (u) => u.semRepeticao && (modo !== 'naHora' || u.certa) && !UNIDADES[u.unidade].some((i) => marcados.has(i)),
  );
  const d = completou.digito;
  const digito = d && d.semConflito && (modo !== 'naHora' || d.certo) ? d.digito : 0;

  r.unidades = celebra.map((u) => u.unidade);
  r.digito = digito;
  if (celebra.length) {
    const total = unidadesCompletas(depois.celulas);
    celebra.forEach((_, k) => {
      r.sons.push({ nome: 'unidade', emMs: SINO_DEPOIS_MS + ENTRE_SINOS_MS * k, degrau: degrauDaEscada(total - celebra.length + 1 + k) });
    });
    r.onda = ondaDas(
      celebra.map((u) => u.unidade),
      celula,
    );
  }
  if (digito) {
    r.sons.push({ nome: 'digito', emMs: SINO_DEPOIS_MS + ENTRE_SINOS_MS * celebra.length + DIGITO_DEPOIS_MS, digito });
    r.pulso = [];
    depois.celulas.forEach((c, i) => {
      if (valorDe(c) === digito) r.pulso.push({ celula: i, atraso: distancia(i, celula) * ATRASO_NO_PULSO_MS });
    });
  }
  if (celebra.length && digito) r.vibracao = { padrao: VIBRA.unidadeEDigito, emMs: 0 };
  else if (celebra.length) r.vibracao = { padrao: VIBRA.unidade, emMs: 0 };
  else if (digito) r.vibracao = { padrao: VIBRA.digito, emMs: 0 };
  return r;
}

/** Várias unidades viram uma onda só: cada casa com o menor atraso; a casa jogada fica fora. */
export function ondaDas(unidades: readonly number[], origem: number): Acende[] {
  const atraso = new Map<number, number>();
  for (const u of unidades) {
    for (const i of UNIDADES[u]) {
      if (i === origem) continue;
      // Linha e coluna: 25 ms por casa; caixa: 60 ms por anel.
      const ms = u < 18 ? distancia(i, origem) * ATRASO_NA_LINHA_MS : distancia(i, origem) * ATRASO_NA_CAIXA_MS;
      atraso.set(i, Math.min(atraso.get(i) ?? Infinity, ms));
    }
  }
  return [...atraso].map(([celula, a]) => ({ celula, atraso: a }));
}

/** A onda final: as 81 casas, 55 ms por anel a partir da casa jogada (5.4). */
export function ondaFinal(origem: number): Acende[] {
  return Array.from({ length: 81 }, (_, i) => ({ celula: i, atraso: distancia(i, origem) * 55 }));
}
