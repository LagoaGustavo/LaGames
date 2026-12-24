/** Onde cada peça cai na tela, e qual peça um toque escolhe. Puro: serve à página e às medições. */
import { livre } from './base.mjs';

/**
 * Encaixa a formação numa área (px). Cada camada sobe um pouco para cima e para a esquerda, e a espessura
 * aparece embaixo e à direita: é o que mostra a altura da pilha. Proporção da peça: 4 de largura por 5 de altura.
 */
export function encaixar(f, area, { degrau = 0.115, max = 72 } = {}) {
  const c = f.largura / 2, l = f.altura / 2, k = f.camadas;
  const w = Math.min(max, Math.floor(Math.min(area.w / (c + k * degrau), area.h / (1.25 * (l + k * degrau)))));
  const h = Math.round(w * 1.25), dx = Math.round(w * degrau), dy = Math.round(h * degrau);
  const larg = c * w + k * dx, alt = l * h + k * dy;
  const x0 = (area.w - larg) / 2 + (k - 1) * dx, y0 = (area.h - alt) / 2 + (k - 1) * dy;
  return { w, h, dx, dy, larg, alt, caixas: f.pos.map((p) => ({ x: x0 + (p.x * w) / 2 - p.z * dx, y: y0 + (p.y * h) / 2 - p.z * dy })) };
}

/** A peça mais alta sob o ponto, ou -1. */
export function sob(f, e, resta, px, py) {
  let m = -1;
  for (let i = 0; i < f.n; i++) if (resta[i]) {
    const c = e.caixas[i];
    if (px >= c.x && px < c.x + e.w && py >= c.y && py < c.y + e.h && (m < 0 || f.pos[i].z > f.pos[m].z)) m = i;
  }
  return m;
}

/**
 * O segundo toque: com uma peça escolhida, se o dedo caiu a até "folga" px de uma igual e livre, é ela. Assim o erro de
 * poucos px não desfaz a escolha. O meio da peça vizinha fica a mais que isso, então dá para trocar de peça de propósito.
 */
export function escolherPar(f, e, resta, faces, sel, px, py, folga) {
  let m = -1, d = folga + 1e-9;
  for (let i = 0; i < f.n; i++) if (i !== sel && resta[i] && faces[i] === faces[sel] && livre(f, resta, i)) {
    const c = e.caixas[i], q = Math.hypot(Math.max(c.x - px, 0, px - c.x - e.w), Math.max(c.y - py, 0, py - c.y - e.h));
    if (q <= d) { d = q; m = i; }
  }
  return m >= 0 ? m : escolher(f, e, resta, px, py, folga);
}

/**
 * O toque com ajuda: peça livre sob o dedo vale. Se caiu numa peça presa ou no vazio, vale a peça livre cuja borda
 * esteja a até "folga" px, a mais perto. Peça livre nunca tem outra apoiada nela; só a vizinha mais alta invade uns px da borda.
 */
export function escolher(f, e, resta, px, py, folga) {
  const s = sob(f, e, resta, px, py);
  if (s >= 0 && livre(f, resta, s)) return s;
  let m = -1, d = folga + 1e-9;
  for (let i = 0; i < f.n; i++) if (livre(f, resta, i)) {
    const c = e.caixas[i];
    const a = Math.max(c.x - px, 0, px - c.x - e.w), b = Math.max(c.y - py, 0, py - c.y - e.h);
    const q = Math.hypot(a, b);
    if (q <= d) { d = q; m = i; }
  }
  return m;
}
