/**
 * A geometria da mesa. Medidas em MEIAS peças: cada peça ocupa 2 × 2 meias, na camada z. Assim uma
 * peça pode ficar a meio caminho das de baixo.
 *
 * Peça livre: nada em cima, e o lado esquerdo OU o direito vazio.
 */

/** O canto de cima, à esquerda, de uma peça. */
export interface Lugar {
  x: number;
  y: number;
  z: number;
}

export type Tamanho = 'curta' | 'media';
/** Todos os que existem. Os sorteados estão em cada `Versao` (niveis.ts). */
export const TAMANHOS: readonly Tamanho[] = ['curta', 'media'];

type Vizinhos = readonly (readonly number[])[];

/** Um lugar da mesa é um índice em `pos`. */
export interface Formacao {
  id: string;
  nome: string;
  tamanho: Tamanho;
  /** Quantas peças. */
  n: number;
  pos: readonly Lugar[];
  /**
   * De cada lugar, os que o cobrem, de qualquer camada: a peça devolvida à mesa pode ficar sobre um buraco, e o que
   * está no fundo dele continua coberto.
   */
  acima: Vizinhos;
  /** O contrário de `acima`. */
  cobertos: Vizinhos;
  /** Os da camada de baixo que o apoiam. */
  abaixo: Vizinhos;
  /** Os que encostam nele dos lados. */
  esq: Vizinhos;
  dir: Vizinhos;
  /** Em meias peças. */
  largura: number;
  altura: number;
  camadas: number;
}

/** De cada lugar: 1 = a peça ainda está na mesa. */
export type Resta = Uint8Array;
/** Dois lugares. */
export type Par = [number, number];

export function montar(id: string, nome: string, tamanho: Tamanho, pos: readonly Lugar[]): Formacao {
  const acima: number[][] = [];
  const cobertos: number[][] = [];
  const abaixo: number[][] = [];
  const esq: number[][] = [];
  const dir: number[][] = [];
  for (const p of pos) {
    const quais = (serve: (dx: number, dz: number) => boolean) =>
      pos.flatMap((q, j) => (Math.abs(q.y - p.y) < 2 && serve(q.x - p.x, q.z - p.z) ? [j] : []));
    acima.push(quais((dx, dz) => dz > 0 && Math.abs(dx) < 2));
    cobertos.push(quais((dx, dz) => dz < 0 && Math.abs(dx) < 2));
    abaixo.push(quais((dx, dz) => dz === -1 && Math.abs(dx) < 2));
    esq.push(quais((dx, dz) => dz === 0 && dx === -2));
    dir.push(quais((dx, dz) => dz === 0 && dx === 2));
  }
  return {
    id, nome, tamanho, n: pos.length, pos, acima, cobertos, abaixo, esq, dir,
    largura: Math.max(...pos.map((p) => p.x)) + 2,
    altura: Math.max(...pos.map((p) => p.y)) + 2,
    camadas: Math.max(...pos.map((p) => p.z)) + 1,
  };
}

export function mesaCheia(f: Formacao): Resta {
  return new Uint8Array(f.n).fill(1);
}

function ha(lugares: readonly number[], resta: Resta): boolean {
  for (const j of lugares) if (resta[j]) return true;
  return false;
}

export function livre(f: Formacao, resta: Resta, i: number): boolean {
  return resta[i] === 1 && !ha(f.acima[i], resta) && (!ha(f.esq[i], resta) || !ha(f.dir[i], resta));
}

export function livres(f: Formacao, resta: Resta): number[] {
  const l: number[] = [];
  for (let i = 0; i < f.n; i++) if (livre(f, resta, i)) l.push(i);
  return l;
}

/** Os pares iguais e livres agora. */
export function pares(f: Formacao, resta: Resta, faces: readonly number[]): Par[] {
  const l = livres(f, resta);
  const ps: Par[] = [];
  for (let a = 0; a < l.length; a++) {
    for (let b = a + 1; b < l.length; b++) if (faces[l[a]] === faces[l[b]]) ps.push([l[a], l[b]]);
  }
  return ps;
}
