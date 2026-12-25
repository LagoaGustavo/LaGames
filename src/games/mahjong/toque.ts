/**
 * Onde cada peça cai na tela, e qual peça um toque escolhe. Puro: sem DOM, para dar para testar e medir.
 *
 * Tudo em px, a partir do canto de cima, à esquerda, da área da mesa. Os números foram medidos com dedo
 * simulado, na menor tela: mexeu aqui, o teste mede de novo.
 */
import { livre, type Formacao, type Resta } from './motor/geometria';

/** Quanto o dedo pode errar a borda de uma peça livre e ainda valer (px), se ele caiu no vazio. */
export const FOLGA = 14;
/** O mesmo, se caiu numa presa. Menor, porque o toque já joga: quem tocou na presa não quer a vizinha. */
export const FOLGA_NA_PRESA = 5;
/** Quanto cada camada anda para a esquerda e para cima, em larguras e em alturas de peça. É também a espessura dela. */
export const DEGRAU = { x: 0.2, y: 0.15 } as const;
const LARGURA_MAXIMA = 72;

export interface Encaixe {
  /** Tamanho da peça. */
  w: number;
  h: number;
  /** O canto de cima, à esquerda, de cada lugar. */
  caixas: readonly { x: number; y: number }[];
}

/** Do começo ao fim da mesa num eixo, em peças: conta só até onde há peça, com o degrau da camada e a espessura dela. */
function vao(f: Formacao, eixo: 'x' | 'y'): { de: number; quanto: number } {
  const cantos = f.pos.map((p) => p[eixo] / 2 - p.z * DEGRAU[eixo]);
  const de = Math.min(...cantos);
  return { de, quanto: Math.max(...cantos) + 1 + DEGRAU[eixo] - de };
}

/**
 * Encaixa a formação na área, no meio. Cada camada sobe um pouco para cima e para a esquerda, e a espessura
 * da peça aparece embaixo e à direita: é o que mostra a altura da pilha. A peça tem 4 de largura por 5 de altura.
 */
export function encaixar(f: Formacao, area: { w: number; h: number }): Encaixe {
  const vx = vao(f, 'x');
  const vy = vao(f, 'y');
  const cabe = Math.min(area.w / vx.quanto, area.h / (1.25 * vy.quanto));
  const w = Math.max(1, Math.min(LARGURA_MAXIMA, Math.floor(2 * cabe) / 2));
  const h = w * 1.25;
  const dx = w * DEGRAU.x;
  const dy = h * DEGRAU.y;
  const x0 = (area.w - vx.quanto * w) / 2 - vx.de * w;
  const y0 = (area.h - vy.quanto * h) / 2 - vy.de * h;
  return { w, h, caixas: f.pos.map((p) => ({ x: x0 + (p.x * w) / 2 - p.z * dx, y: y0 + (p.y * h) / 2 - p.z * dy })) };
}

/**
 * Quem é desenhada antes: de baixo para cima e, em cada camada, na ordem de leitura. No mesmo ponto, vê-se a última.
 */
export function antesNaTela(f: Formacao, a: number, b: number): number {
  const [p, q] = [f.pos[a], f.pos[b]];
  return p.z - q.z || p.y - q.y || p.x - q.x;
}

/** A peça que se vê no ponto, livre ou presa, com a lateral dela. -1: só a mesa. */
export function sob(f: Formacao, e: Encaixe, resta: Resta, x: number, y: number): number {
  const [dx, dy] = [e.w * DEGRAU.x, e.h * DEGRAU.y];
  let achada = -1;
  for (let i = 0; i < f.n; i++) {
    if (!resta[i]) continue;
    const [u, v] = [x - e.caixas[i].x, y - e.caixas[i].y];
    // O bloco é a face arrastada até a espessura: de 0 a 1, quanto dela já andou quando passa pelo ponto.
    const dentro = u >= 0 && v >= 0 && Math.max(0, (u - e.w) / dx, (v - e.h) / dy) < Math.min(1, u / dx, v / dy);
    if (dentro && (achada < 0 || antesNaTela(f, achada, i) < 0)) achada = i;
  }
  return achada;
}

export interface Encosto {
  x: number;
  y: number;
  /** ms. */
  quando: number;
}
/** Na mesa: o segundo toque levaria a peça que estava embaixo, sem dar tempo de vê-la. */
export const DUPLO = { ms: 200, px: 9 } as const;
/** No espaço: a vizinha escorrega para baixo do dedo. A folga é menor que meia peça: tocar em duas seguidas vale. */
export const DUPLO_NO_ESPACO = { ms: 300, px: 15 } as const;

/** O segundo toque de quem bate duas vezes no mesmo ponto. */
export function repetido(antes: Encosto, agora: Encosto, limite: { ms: number; px: number }): boolean {
  return agora.quando - antes.quando < limite.ms && Math.hypot(agora.x - antes.x, agora.y - antes.y) < limite.px;
}

/** O toque com ajuda: a peça livre sob o dedo; se ele caiu numa presa ou no vazio, a livre mais perto. -1: nenhuma. */
export function escolher(f: Formacao, e: Encaixe, resta: Resta, x: number, y: number, folga = FOLGA, folgaNaPresa = FOLGA_NA_PRESA): number {
  const embaixo = sob(f, e, resta, x, y);
  if (embaixo >= 0 && livre(f, resta, embaixo)) return embaixo;
  let achada = -1;
  let menor = (embaixo >= 0 ? folgaNaPresa : folga) + 1e-9;
  for (let i = 0; i < f.n; i++) {
    if (!livre(f, resta, i)) continue;
    const c = e.caixas[i];
    const longe = Math.hypot(Math.max(c.x - x, 0, x - c.x - e.w), Math.max(c.y - y, 0, y - c.y - e.h));
    if (longe <= menor) {
      menor = longe;
      achada = i;
    }
  }
  return achada;
}

/** As peças que prendem esta, para piscarem: as de cima ou, sem nenhuma em cima, as dos dois lados. */
export function quemPrende(f: Formacao, resta: Resta, i: number): number[] {
  if (livre(f, resta, i)) return [];
  const naMesa = (j: number) => resta[j] === 1;
  const emCima = f.acima[i].filter(naMesa);
  return emCima.length ? emCima : [...f.esq[i], ...f.dir[i]].filter(naMesa);
}
