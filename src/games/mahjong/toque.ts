/**
 * Onde cada peça cai na tela, e qual peça um toque escolhe. Puro: sem DOM, para dar para testar e medir.
 *
 * Tudo em px, a partir do canto de cima, à esquerda, da área da mesa. Os números foram medidos com dedo
 * simulado (docs/jogos/mahjong-estudo.md, 5.3): mexeu aqui, o teste mede de novo.
 */
import { livre, type Formacao, type Resta } from './motor/geometria';

/** Quanto o dedo pode errar a borda de uma peça livre e ainda valer (px). */
export const FOLGA = 14;
/** Quanto cada camada sobe, em relação ao tamanho da peça. */
const DEGRAU = 0.115;
const LARGURA_MAXIMA = 72;

export interface Encaixe {
  /** Tamanho da peça. */
  w: number;
  h: number;
  /** O canto de cima, à esquerda, de cada lugar. */
  caixas: readonly { x: number; y: number }[];
}

/**
 * Encaixa a formação na área, no meio. Cada camada sobe um pouco para cima e para a esquerda, e a espessura
 * da peça aparece embaixo e à direita: é o que mostra a altura da pilha. A peça tem 4 de largura por 5 de altura.
 */
export function encaixar(f: Formacao, area: { w: number; h: number }): Encaixe {
  const colunas = f.largura / 2;
  const linhas = f.altura / 2;
  const degraus = f.camadas * DEGRAU;
  const cabe = Math.floor(Math.min(area.w / (colunas + degraus), area.h / (1.25 * (linhas + degraus))));
  const w = Math.max(1, Math.min(LARGURA_MAXIMA, cabe));
  const h = Math.round(w * 1.25);
  const dx = Math.round(w * DEGRAU);
  const dy = Math.round(h * DEGRAU);
  const x0 = (area.w - (colunas * w + f.camadas * dx)) / 2 + (f.camadas - 1) * dx;
  const y0 = (area.h - (linhas * h + f.camadas * dy)) / 2 + (f.camadas - 1) * dy;
  return { w, h, caixas: f.pos.map((p) => ({ x: x0 + (p.x * w) / 2 - p.z * dx, y: y0 + (p.y * h) / 2 - p.z * dy })) };
}

/** A peça mais alta sob o ponto, livre ou presa. -1: só a mesa. */
export function sob(f: Formacao, e: Encaixe, resta: Resta, x: number, y: number): number {
  let achada = -1;
  for (let i = 0; i < f.n; i++) {
    if (!resta[i]) continue;
    const c = e.caixas[i];
    const dentro = x >= c.x && x < c.x + e.w && y >= c.y && y < c.y + e.h;
    if (dentro && (achada < 0 || f.pos[i].z > f.pos[achada].z)) achada = i;
  }
  return achada;
}

/** Das peças livres que servem, a de borda mais perto do ponto, se estiver dentro da folga. -1: nenhuma. */
function maisPerto(f: Formacao, e: Encaixe, resta: Resta, x: number, y: number, folga: number, serve: (i: number) => boolean): number {
  let achada = -1;
  let menor = folga + 1e-9;
  for (let i = 0; i < f.n; i++) {
    if (!serve(i) || !livre(f, resta, i)) continue;
    const c = e.caixas[i];
    const longe = Math.hypot(Math.max(c.x - x, 0, x - c.x - e.w), Math.max(c.y - y, 0, y - c.y - e.h));
    if (longe <= menor) {
      menor = longe;
      achada = i;
    }
  }
  return achada;
}

/** O toque com ajuda: a peça livre sob o dedo; se ele caiu numa presa ou no vazio, a livre mais perto. -1: nenhuma. */
export function escolher(f: Formacao, e: Encaixe, resta: Resta, x: number, y: number, folga = FOLGA): number {
  const embaixo = sob(f, e, resta, x, y);
  if (embaixo >= 0 && livre(f, resta, embaixo)) return embaixo;
  return maisPerto(f, e, resta, x, y, folga, () => true);
}

/**
 * O segundo toque, com uma peça já escolhida: se há uma igual e livre dentro da folga, é ela. Assim um erro de
 * poucos px não desfaz a escolha. O meio da peça vizinha fica mais longe que isso: dá para trocar de propósito.
 */
export function escolherPar(f: Formacao, e: Encaixe, resta: Resta, faces: readonly number[], escolhida: number, x: number, y: number, folga = FOLGA): number {
  const par = maisPerto(f, e, resta, x, y, folga, (i) => i !== escolhida && faces[i] === faces[escolhida]);
  return par >= 0 ? par : escolher(f, e, resta, x, y, folga);
}

/** As peças que prendem esta, para piscarem: as de cima ou, sem nenhuma em cima, as dos dois lados. */
export function quemPrende(f: Formacao, resta: Resta, i: number): number[] {
  if (livre(f, resta, i)) return [];
  const naMesa = (j: number) => resta[j] === 1;
  const emCima = f.acima[i].filter(naMesa);
  return emCima.length ? emCima : [...f.esq[i], ...f.dir[i]].filter(naMesa);
}
