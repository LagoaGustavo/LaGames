/**
 * Os níveis, e o que cada versão do sorteio usa. O nível de uma mesa é a "armadilha": em quantas de 24
 * partidas um jogador simulado, atento mas que não imagina o futuro, acaba travado. No Fácil cada desenho
 * aparece só 2 vezes, e aí não existe escolha errada: ninguém trava. Hoje só ele é sorteado; Médio e Difícil continuam
 * aqui pelos desafios, folhetos e partidas da versão 1.
 *
 * VERSÃO PUBLICADA NUNCA MUDA: dela saem os desafios dos dias passados. Para mudar o que está em `Versao`
 * (tamanhos, níveis, formações, faixas, jogador, quantas partidas, sorteios e desenhos), crie outra linha em VERSOES, com
 * data pelo menos 30 dias depois de publicada, e deixe a antiga como está.
 *
 * O resto NÃO tem versão e vale para todos os dias: `solta` e `jogar` daqui, e as contas de gerador.ts, saida.ts
 * (desmontar), desafio.ts e aleatorio.ts. Mudar uma delas muda os dias já publicados: antes, leve-a para dentro de
 * `Versao`, com a de hoje na versão 1. O teste "foto" acusa o descuido.
 */
import type { Sorteio } from './aleatorio';
import { FORMACOES_DA_V1, FORMACOES_DA_V2 } from './formacoes';
import { livre, mesaCheia, pares, type Formacao, type Par, type Resta, type Tamanho } from './geometria';

export type Nivel = 'facil' | 'medio' | 'dificil';
/** Todos os que existem nos dados. Os sorteados estão em cada `Versao`. */
export const NIVEIS: readonly Nivel[] = ['facil', 'medio', 'dificil'];

export interface Faixa {
  /** Numa mesa de n peças, quantos desenhos aparecem 4 vezes. Os outros aparecem 2. */
  quartetos: (n: number) => number;
  /** A armadilha: do mínimo ao máximo, os dois inclusive. */
  de: number;
  ate: number;
}

/** Escolhe um dos pares livres. */
export type Jogador = (f: Formacao, resta: Resta, faces: readonly number[], ps: readonly Par[], sorteio: Sorteio) => Par;

export interface Versao {
  versao: number;
  /** A primeira data que usa esta versão. */
  desde: string;
  /** Os sorteados. A ordem também é do sorteio. */
  tamanhos: readonly Tamanho[];
  niveis: readonly Nivel[];
  formacoes: Readonly<Record<Tamanho, readonly Formacao[]>>;
  faixas: Readonly<Record<Nivel, Faixa>>;
  jogador: Jogador;
  /** Quantas partidas simuladas medem a armadilha. */
  partidas: number;
  /** Quantos sorteios até aceitar a mesa mais perto da faixa. */
  teto: number;
  /** Quantos desenhos existem para sortear. */
  desenhos: number;
}

/** Quantas peças novas um par solta. */
export function solta(f: Formacao, resta: Resta, [a, b]: Par): number {
  const perto = new Set<number>();
  for (const i of [a, b]) {
    for (const l of [f.abaixo[i], f.esq[i], f.dir[i]]) for (const j of l) if (resta[j]) perto.add(j);
  }
  perto.delete(a);
  perto.delete(b);
  let n = 0;
  for (const j of perto) if (livre(f, resta, j)) n--;
  resta[a] = resta[b] = 0;
  for (const j of perto) if (livre(f, resta, j)) n++;
  resta[a] = resta[b] = 1;
  return n;
}

/** Primeiro os pares sem risco (todas as cópias que restam estão livres); depois o que solta mais peças. */
const atento: Jogador = (f, resta, faces, ps, sorteio) => {
  const copias = new Map<number, number>();
  const soltas = new Map<number, number>();
  for (let i = 0; i < f.n; i++) {
    if (!resta[i]) continue;
    copias.set(faces[i], (copias.get(faces[i]) ?? 0) + 1);
    if (livre(f, resta, i)) soltas.set(faces[i], (soltas.get(faces[i]) ?? 0) + 1);
  }
  let melhor = ps[0];
  let nota = -Infinity;
  for (const p of ps) {
    const d = faces[p[0]];
    const n = (copias.get(d) === soltas.get(d) ? 100 : 0) + solta(f, resta, p) + sorteio() * 0.9;
    if (n > nota) {
      nota = n;
      melhor = p;
    }
  }
  return melhor;
};

/** Joga até limpar ou travar. */
export function jogar(f: Formacao, faces: readonly number[], jogador: Jogador, sorteio: Sorteio) {
  const resta = mesaCheia(f);
  const jogadas: Par[] = [];
  for (let ps = pares(f, resta, faces); ps.length; ps = pares(f, resta, faces)) {
    const [a, b] = jogador(f, resta, faces, ps, sorteio);
    resta[a] = resta[b] = 0;
    jogadas.push([a, b]);
  }
  return { limpou: jogadas.length * 2 === f.n, resta, jogadas };
}

const V1: Versao = {
  versao: 1,
  desde: '2026-12-23',
  tamanhos: ['curta', 'media'],
  niveis: ['facil', 'medio', 'dificil'],
  formacoes: FORMACOES_DA_V1,
  faixas: {
    facil: { quartetos: () => 0, de: 0, ate: 0 },
    medio: { quartetos: (n) => Math.floor(n / 8), de: 1, ate: 10 },
    dificil: { quartetos: (n) => Math.floor(n / 4), de: 11, ate: 24 },
  },
  jogador: atento,
  partidas: 24,
  teto: 200,
  desenhos: 36,
};

export const VERSOES: readonly Versao[] = [
  V1,
  // Só um nível: cada desenho aparece 2 vezes e sempre dá para terminar.
  { ...V1, versao: 2, desde: '2026-12-26', niveis: ['facil'], formacoes: FORMACOES_DA_V2 },
];

/** A versão mais nova: a do jogo livre. */
export const ALGORITMO = VERSOES[VERSOES.length - 1].versao;

export function regrasDaVersao(versao: number): Versao {
  const v = VERSOES.find((x) => x.versao === versao);
  if (!v) throw new Error(`Versão do sorteio desconhecida: ${versao}.`);
  return v;
}

/** Em quantas partidas simuladas a mesa trava. */
export function armadilha(f: Formacao, faces: readonly number[], v: Versao, sorteio: Sorteio): number {
  let travou = 0;
  for (let i = 0; i < v.partidas; i++) if (!jogar(f, faces, v.jogador, sorteio).limpou) travou++;
  return travou;
}
