/**
 * O dedo na roda, sem tela (design, seção 5). Posições em px a partir do centro da roda.
 *
 * Cada letra tem duas áreas. No miolo ela entra na hora. No anel em volta, só se o dedo VIRAR ali:
 * quem passa reto está a caminho de outra letra.
 */
export type Ponto = readonly [number, number];
export interface Areas {
  anel: number;
  miolo: number;
}

/** Centros das letras: a primeira no alto, no sentido do relógio. */
export function centros(n: number, raio: number): Ponto[] {
  return Array.from({ length: n }, (_, i): Ponto => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * raio, Math.sin(a) * raio];
  });
}

/**
 * Quem vai de uma letra à segunda seguinte passa a `passagem` px da letra do meio: o miolo fica
 * menor que isso. Com 5 letras, ou em roda grande, sobra espaço e o miolo vira a área toda.
 */
export function areas(n: number, raio: number): Areas {
  const passagem = raio * (1 - Math.cos((2 * Math.PI) / n));
  const anel = Math.min(36, raio * Math.sin(Math.PI / n) * 0.96);
  return { anel, miolo: Math.max(16, Math.min(anel, passagem - 13)) };
}

/** O anel que o dedo cruza sem entrar no miolo: o ponto mais perto da letra, e de onde ele vinha. */
interface Perto {
  i: number;
  dist: number;
  em: Ponto;
  de: Ponto;
}

export interface Gesto {
  /** As letras já ligadas, na ordem. Vazio: encostou no vazio e ainda não entrou em nenhuma. */
  traco: readonly number[];
  ultimo: Ponto;
  cs: readonly Ponto[];
  area: Areas;
  rastro: readonly Ponto[];
  perto: Perto | null;
  /** A letra em que o dedo está, já resolvida; −1 = nenhuma. */
  dentro: number;
  /** Já ligou alguma letra a outra, mesmo que tenha voltado: não é mais um toque. */
  arrastou: boolean;
}

const VIRADA = (38 * Math.PI) / 180;
/** De quão longe se olha a direção de chegada e a de saída, em px. */
const ANTES = 22;
const DEPOIS = 9;
/** O rastro só guarda pontos a esta distância: dedo parado ou tremendo não o enche de ruído. */
const GRAO = 3;
const RASTRO = 20;

const longe = (a: Ponto, b: Ponto) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Letra nova entra; a penúltima desfaz a última; letra já usada no meio do traço é ignorada. */
function entrar(traco: readonly number[], i: number): readonly number[] {
  if (traco.length > 1 && traco[traco.length - 2] === i) return traco.slice(0, -1);
  return traco.includes(i) ? traco : [...traco, i];
}

function maisPerto(cs: readonly Ponto[], p: Ponto): { i: number; dist: number } {
  let i = -1;
  let dist = Infinity;
  cs.forEach((c, j) => {
    const d = longe(c, p);
    if (d < dist) {
      dist = d;
      i = j;
    }
  });
  return { i, dist };
}

export function comecar(cs: readonly Ponto[], area: Areas, ponto: Ponto): Gesto {
  const { i, dist } = maisPerto(cs, ponto);
  const dentro = dist <= area.anel ? i : -1;
  return { cs, area, traco: dentro < 0 ? [] : [dentro], rastro: [ponto], perto: null, dentro, ultimo: ponto, arrastou: false };
}

/** O dedo andou. Confere o trecho inteiro desde o último aviso: dedo rápido não pula letra. */
export function mover(g: Gesto, ponto: Ponto): Gesto {
  const [ax, ay] = g.ultimo;
  const passos = Math.max(1, Math.ceil(longe(ponto, g.ultimo) / 3));
  let { traco, rastro, perto, dentro, arrastou } = g;
  for (let k = 1; k <= passos; k++) {
    const p: Ponto = [ax + ((ponto[0] - ax) * k) / passos, ay + ((ponto[1] - ay) * k) / passos];
    if (longe(p, rastro[rastro.length - 1]) >= GRAO) rastro = [...rastro.slice(1 - RASTRO), p];
    const { i: qual, dist } = maisPerto(g.cs, p);
    const i = dist <= g.area.anel ? qual : -1;
    if (i !== dentro) dentro = -1;
    if (perto && perto.i !== i) perto = null;
    if (i < 0 || i === dentro) continue;
    // Veio do vazio: a primeira letra entra como no toque, pela área toda.
    if (dist <= g.area.miolo || !traco.length) {
      traco = entrar(traco, i);
      arrastou ||= traco.length > 1;
      dentro = i;
      perto = null;
    } else if (!perto || dist < perto.dist) {
      let q = rastro.length - 1;
      while (q > 0 && longe(rastro[q], p) < ANTES) q--;
      perto = { i, dist, em: p, de: rastro[q] };
    } else if (longe(p, perto.em) >= DEPOIS && longe(perto.em, perto.de) >= ANTES / 2) {
      const chegou = Math.atan2(perto.em[1] - perto.de[1], perto.em[0] - perto.de[0]);
      const saiu = Math.atan2(p[1] - perto.em[1], p[0] - perto.em[0]);
      const virou = Math.abs(((saiu - chegou + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (virou > VIRADA) {
        traco = entrar(traco, i);
        arrastou ||= traco.length > 1;
        dentro = i;
        perto = null;
      }
    }
  }
  return { ...g, traco, rastro, perto, dentro, ultimo: ponto, arrastou };
}

/** A letra em que o dedo encosta de lado, ou −1. A tela a mostra acesa de leve ANTES de soltar. */
export function candidata(g: Gesto): number {
  return g.perto && !g.traco.includes(g.perto.i) ? g.perto.i : -1;
}

/** Soltou: entra a candidata, que já estava à vista. Soltar nunca desfaz uma letra. */
export function soltar(g: Gesto): readonly number[] {
  const i = candidata(g);
  return i < 0 ? g.traco : [...g.traco, i];
}

/**
 * O que fazer quando outro dedo encosta. Se o primeiro só tocou numa letra, ela vale como toque e a vez passa
 * para o segundo (dois polegares); se já arrasta, ou anda no vazio, o segundo é ignorado.
 */
export function outroDedo(g: Gesto): 'ignorar' | 'passarAVez' {
  return g.arrastou || candidata(g) >= 0 || !g.traco.length ? 'ignorar' : 'passarAVez';
}

/** Soltou sem ligar letras: foi um toque nesta letra. −1 = não foi toque. */
export function toque(g: Gesto): number {
  return !g.arrastou && g.traco.length === 1 && candidata(g) < 0 ? g.traco[0] : -1;
}
