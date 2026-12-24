/**
 * O acervo: as palavras que o jogo pede e as rodas que as juntam. Uma versão dele nunca muda depois
 * de publicada, porque a posição de cada roda na lista decide o desafio de cada dia (design 9.2).
 */
import { cabe, chave, mascara } from './letras';

export type Letras = 5 | 6 | 7;
export const LETRAS: readonly Letras[] = [5, 6, 7];
export const MENOS_PALAVRAS = 3;
/** Com 5 letras, só até 8 palavras; com 6 e 7, até 12. */
export const maisPalavras = (letras: Letras): number => (letras === 5 ? 8 : 12);

/** Uma roda: as letras em ordem alfabética, as palavras que cabem nela e em quantas rodas cada uma cabe. */
export interface Roda {
  letras: string;
  palavras: readonly string[];
  peso: readonly number[];
  /** O que não pode ser lido em volta da roda: as pedidas de 4 letras ou mais e as que o jogo cala. */
  evitar: readonly string[];
}

/** O que os arquivos de dados trazem. */
export interface DadosDoAcervo {
  versao: number;
  /** Separadas por espaço, em ordem alfabética. */
  pedidas: string;
  /** Letras e até quantas palavras a roda aguenta, separadas por espaço: "abcor8". */
  rodas: string;
  /** Palavras que a roda nunca deixa ler em volta. */
  caladas: string;
}

export interface Acervo {
  versao: number;
  pedidas: readonly string[];
  /** Todas as rodas, na ordem do arquivo. */
  rodas: readonly string[];
  /** As letras das rodas que aguentam esta medida, na ordem do arquivo. */
  comMedida(letras: Letras, quantas: number): readonly string[];
  roda(letras: string): Roda;
}

interface Item {
  p: string;
  k: string;
  m: number;
}

const separar = (texto: string) => texto.split(/\s+/).filter(Boolean);
const itensDe = (palavras: readonly string[]): Item[] =>
  palavras.map((p) => {
    const k = chave(p);
    return { p, k, m: mascara(k) };
  });

export function abrirAcervo(dados: DadosDoAcervo): Acervo {
  const pedidas = itensDe(separar(dados.pedidas));
  const caladas = itensDe(separar(dados.caladas));
  const rodas = separar(dados.rodas).map((r) => {
    const [, letras, max] = /^([a-z]+)(\d+)$/.exec(r)!;
    return { letras, max: Number(max), m: mascara(letras) };
  });
  const dentro = (itens: readonly Item[], letras: string, m: number) => itens.filter((i) => !(i.m & ~m) && cabe(i.k, letras));
  const prontas = new Map<string, Roda>();
  const pesos = new Map<string, number>();
  const pesoDe = (i: Item) => {
    let peso = pesos.get(i.p);
    if (peso === undefined) {
      peso = rodas.filter((r) => !(i.m & ~r.m) && cabe(i.k, r.letras)).length;
      pesos.set(i.p, peso);
    }
    return peso;
  };
  return {
    versao: dados.versao,
    pedidas: pedidas.map((i) => i.p),
    rodas: rodas.map((r) => r.letras),
    comMedida: (letras, quantas) => rodas.filter((r) => r.letras.length === letras && r.max >= quantas).map((r) => r.letras),
    roda(letras) {
      let pronta = prontas.get(letras);
      if (!pronta) {
        const m = mascara(letras);
        const dela = dentro(pedidas, letras, m);
        const evitar = [...dela.filter((i) => i.k.length >= 4), ...dentro(caladas, letras, m)].map((i) => i.k);
        pronta = { letras, palavras: dela.map((i) => i.p), peso: dela.map(pesoDe), evitar };
        prontas.set(letras, pronta);
      }
      return pronta;
    },
  };
}
