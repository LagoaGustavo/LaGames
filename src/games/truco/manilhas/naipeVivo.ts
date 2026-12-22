/**
 * Naipe vivo, a parte pura: como as vizinhas abrem espaço quando a manilha vem para a frente, e
 * onde ficam as línguas de fogo e as brasas do zap. O desenho e o movimento ficam em
 * `componentes/manilhas/` (NaipeVivo.tsx, paDoNaipeVivo.ts, naipe-vivo.css).
 */
import type { ForcaDaManilha, Leque } from './roteiro';

/** O passo do leque sobreposto (design [7]: 0,62× a largura), quando a mão tem uma carta só. */
const PASSO_DO_LEQUE = 0.62;
/** Folga mínima entre as cartas afastadas e a borda do palco, em px. */
const MARGEM = 6;

interface Afastamento {
  /** No PA completo, a manilha vem para a frente das vizinhas (e elas abrem espaço). */
  frente: boolean;
  /** Escala que a manilha segura enquanto está à frente. */
  segura: number;
  /** Escala das vizinhas afastadas. */
  vizinho: number;
  /** Quanto as cartas à esquerda vão para a esquerda (fração do afastamento). */
  esquerda: number;
  /** Fração do PA em que a manilha volta para trás da vizinha e as vizinhas voltam ao lugar. */
  volta: number;
}

export const AFASTAMENTO: Readonly<Record<ForcaDaManilha, Afastamento>> = {
  1: { frente: false, segura: 1, vizinho: 1, esquerda: 0, volta: 1 },
  2: { frente: true, segura: 1.1, vizinho: 0.97, esquerda: 0.3, volta: 0.72 },
  3: { frente: true, segura: 1.12, vizinho: 0.95, esquerda: 0.38, volta: 0.76 },
  4: { frente: true, segura: 1.18, vizinho: 0.92, esquerda: 0.55, volta: 0.74 },
};

/**
 * Para onde vai cada carta da mão (px na horizontal) enquanto a manilha de `indice` está à frente.
 * A carta à DIREITA sai de baixo dela por inteiro (é o canto esquerdo dela, com o índice, que a
 * manilha cobriria); as da esquerda vão um pouco para o outro lado. Tudo preso às bordas do palco.
 */
export function planejarAfastamento(forca: ForcaDaManilha, indice: number, leque: Leque): number[] {
  const { centros, largura: w, escala, larguraDoPalco } = leque;
  const ef = AFASTAMENTO[forca];
  const escalaDaCarta = w / escala / 104;
  const passo = centros.length > 1 ? Math.abs(centros[1]! - centros[0]!) : PASSO_DO_LEQUE * w;
  const afasta = w - passo + ((ef.segura - 1) * w) / 2 + 3 * escalaDaCarta - ((1 - ef.vizinho) * w) / 2;
  const temDireita = indice < centros.length - 1;
  const daManilha = temDireita ? -0.3 * afasta : 0.12 * afasta;
  const dx = centros.map((_, j) => (j === indice ? daManilha : j > indice ? daManilha + afasta : daManilha - ef.esquerda * afasta));
  let esquerda = Infinity;
  let direita = -Infinity;
  centros.forEach((x, j) => {
    const meia = (w / 2) * (j === indice ? ef.segura : ef.vizinho);
    esquerda = Math.min(esquerda, x + dx[j]! - meia);
    direita = Math.max(direita, x + dx[j]! + meia);
  });
  const correcao = esquerda < MARGEM ? MARGEM - esquerda : direita > larguraDoPalco - MARGEM ? larguraDoPalco - MARGEM - direita : 0;
  return dx.map((v) => v + correcao);
}

/**
 * As 15 línguas de fogo pela borda do zap: 7 em cima e 4 de cada lado, lambendo para cima e um
 * pouco para fora (a base fica atrás da carta). `x`, `y` em % da carta; `h` em px numa carta de
 * 104; `r` em graus; `d` (s) é meia volta do laço (vai e volta), `atraso` (s) o desencontro.
 */
export const LINGUAS: readonly { x: number; y: number; h: number; r: number; d: number; atraso: number }[] = [
  ...[
    [7, 40, -16],
    [20, 56, -7],
    [35, 48, -3],
    [50, 66, 0],
    [65, 50, 3],
    [80, 58, 7],
    [93, 38, 16],
  ].map(([x, h, r]) => ({ x: x!, y: 5, h: h!, r: r! })),
  ...[
    [18, 36, -34],
    [40, 32, -40],
    [62, 27, -46],
    [84, 21, -54],
  ].flatMap(([y, h, r]) => [
    { x: 4, y: y!, h: h!, r: r! },
    { x: 96, y: y!, h: h!, r: -r! },
  ]),
].map((l, i) => ({ ...l, d: 0.5 + ((i * 37) % 40) / 100, atraso: -((i * 53) % 90) / 100 }));

/**
 * As 9 brasas que sobem sem parar do zap vivo. `x` em % da largura; `dx` e `sobe` em px numa carta
 * de 104; `t` o tamanho; `d` (s) a volta; `atraso` (s) negativo, para já nascerem espalhadas.
 */
export const BRASAS: readonly { x: number; d: number; dx: number; sobe: number; t: number; atraso: number; rubra: boolean }[] = [12, 26, 38, 50, 61, 73, 85, 31, 67].map(
  (x, i) => {
    const d = [1.5, 1.9, 1.7, 2.1, 1.6, 1.8, 1.45, 2.2, 1.75][i]!;
    return {
      x,
      d,
      dx: [-10, 8, -6, 12, -8, 10, -12, 6, -4][i]!,
      sobe: [90, 120, 100, 130, 95, 115, 85, 140, 110][i]!,
      t: [5, 4, 6, 5, 4, 6, 5, 4, 5][i]!,
      atraso: Number((-d * ((i * 0.37) % 1)).toFixed(2)),
      rubra: i % 3 === 1,
    };
  },
);
