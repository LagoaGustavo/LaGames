/**
 * O foco do teclado e do leitor de tela na mesa (design, seção 8): para onde as setas levam e para onde ele vai
 * quando a peça sai. Puro: recebe a mesa e onde cada peça está.
 */
import { livres, type Formacao, type Resta } from './motor/geometria';
import type { Encaixe } from './toque';

/** Ninguém tem o foco: a página, um elemento que saiu dela, ficou coberto ou foi desligado. */
export function focoPerdido(ativo: Element | null): boolean {
  return !ativo || ativo === ativo.ownerDocument.body || !ativo.isConnected || ativo.closest('[inert], [hidden], :disabled') !== null;
}

/** A peça livre mais perto do lugar `de`; sem lugar (-1), a primeira. -1: nenhuma livre. */
export function livrePerto(f: Formacao, e: Encaixe, resta: Resta, de: number): number {
  const l = livres(f, resta);
  if (de < 0) return l[0] ?? -1;
  const longe = (i: number) => Math.hypot(e.caixas[i].x - e.caixas[de].x, e.caixas[i].y - e.caixas[de].y);
  return l.reduce((melhor, i) => (melhor < 0 || longe(i) < longe(melhor) ? i : melhor), -1);
}

const SETAS: Readonly<Record<string, { lado?: 1 | -1; sobe?: 1 | -1 }>> = {
  ArrowLeft: { lado: -1 },
  ArrowRight: { lado: 1 },
  ArrowUp: { sobe: -1 },
  ArrowDown: { sobe: 1 },
};
export const ehSeta = (tecla: string) => tecla in SETAS;

/**
 * Para os lados, a ordem de leitura, faixa por faixa e dando a volta: assim toda peça livre se alcança. Para cima e
 * para baixo, a mais perto naquele rumo.
 */
export function pelaSeta(f: Formacao, e: Encaixe, resta: Resta, de: number, tecla: string): number {
  const { lado, sobe } = SETAS[tecla];
  const { pos } = f;
  const l = livres(f, resta).sort((a, b) => (pos[a].y >> 1) - (pos[b].y >> 1) || pos[a].x - pos[b].x || pos[a].y - pos[b].y);
  if (!l.length) return -1;
  if (sobe) {
    let melhor = -1;
    let menor = Infinity;
    for (const i of l) {
      const frente = (e.caixas[i].y - e.caixas[de].y) * sobe;
      const nota = frente + 2.2 * Math.abs(e.caixas[i].x - e.caixas[de].x);
      if (frente > 4 && nota < menor) {
        menor = nota;
        melhor = i;
      }
    }
    if (melhor >= 0) return melhor;
  }
  return l[(l.indexOf(de) + (lado ?? sobe!) + l.length) % l.length];
}
