/**
 * As 10 cores se distinguem nas 4 visões e aparecem no chão dos dois temas, já com o caco mais claro
 * e o mais escuro (docs/jogos/connect-design.md, seção 3). E o CSS tem os mesmos valores.
 */
import { describe, expect, it } from 'vitest';
import { CORES } from './motor/cores';
import { MAXIMO_DE_CORES } from './motor/geometria';
import { FUNDOS, PALETA, SIMBOLOS, contraste, luz, misturar, tonsDe, type Tema } from './paleta';

// Como nas manilhas do Truco: sem processar CSS, o Vitest entrega o `.css?raw` vazio, e o tsconfig
// não traz os tipos do Node. Por isso o `fs` vem por import dinâmico, tipado aqui.
const { readFileSync } = (await import(/* @vite-ignore */ `node:${'fs'}`)) as { readFileSync: (caminho: URL, codificacao: 'utf8') => string };
const css = readFileSync(new URL('./tabuleiro.css', import.meta.url), 'utf8');

const TEMAS: readonly Tema[] = ['claro', 'escuro'];
type Terno = readonly [number, number, number];

/* ------------------------------------------------------------------ As contas de cor */

const linear = (hex: string): Terno => {
  const canal = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [canal(1), canal(3), canal(5)];
};

/** Daltonismo total em luz linear (Machado, Oliveira e Fernandes, 2009). */
const VISOES: Readonly<Record<string, readonly Terno[]>> = {
  comum: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

function vista(hex: string, visao: string): Terno {
  const [r, g, b] = linear(hex);
  const [x, y, z] = VISOES[visao].map((m) => Math.min(1, Math.max(0, m[0] * r + m[1] * g + m[2] * b)));
  return [x, y, z];
}

function lab([r, g, b]: Terno): Terno {
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Distância entre duas cores como o olho vê (CIEDE2000). */
function distancia([l1, a1, b1]: Terno, [l2, a2, b2]: Terno): number {
  const rad = Math.PI / 180;
  const c7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const g = 0.5 * (1 - Math.sqrt(c7 / (c7 + 25 ** 7)));
  const p1 = a1 * (1 + g);
  const p2 = a2 * (1 + g);
  const c1 = Math.hypot(p1, b1);
  const c2 = Math.hypot(p2, b2);
  const angulo = (b: number, a: number) => (Math.atan2(b, a) / rad + 360) % 360;
  const h1 = angulo(b1, p1);
  const h2 = angulo(b2, p2);
  const cinza = c1 * c2 === 0;
  let dh = cinza ? 0 : h2 - h1;
  if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  let hm = h1 + h2;
  if (!cinza) hm = Math.abs(h1 - h2) <= 180 ? hm / 2 : (hm < 360 ? hm + 360 : hm - 360) / 2;
  const lm = (l1 + l2) / 2;
  const cm = (c1 + c2) / 2;
  const t =
    1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const sl = 1 + (0.015 * (lm - 50) ** 2) / Math.sqrt(20 + (lm - 50) ** 2);
  const sc = 1 + 0.045 * cm;
  const sh = 1 + 0.015 * cm * t;
  const rt = -2 * Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  const dl = (l2 - l1) / sl;
  const dc = (c2 - c1) / sc;
  const dhh = (2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad)) / sh;
  return Math.sqrt(dl ** 2 + dc ** 2 + dhh ** 2 + rt * dc * dhh);
}

/* ------------------------------------------------------------------ Os testes */

it('as contas batem com valores conhecidos', () => {
  expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  expect(luz('#FFFFFF')).toBeCloseTo(1, 5);
  expect(misturar('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  // Pares de Sharma, Wu e Dalal (2005).
  expect(distancia([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4);
  expect(distancia([50, 2.5, 0], [73, 25, -18])).toBeCloseTo(27.1492, 4);
  expect(distancia([2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514])).toBeCloseTo(0.9082, 4);
});

it('cada cor tem nome, símbolo e os dois temas', () => {
  expect(CORES).toHaveLength(MAXIMO_DE_CORES);
  expect(new Set(SIMBOLOS).size).toBe(MAXIMO_DE_CORES);
  for (const tema of TEMAS) expect(new Set(PALETA[tema]).size).toBe(MAXIMO_DE_CORES);
});

describe.each(TEMAS)('no tema %s', (tema) => {
  const cores = CORES.map((_, cor) => tonsDe(cor, tema));

  /** A menor distância entre duas das primeiras cores, contando os três tons, na pior visão. */
  function menorDistancia(quantas: number): number {
    let menor = Infinity;
    for (const visao of Object.keys(VISOES)) {
      const vistas = cores.slice(0, quantas).map((t) => [t.caco, t.claro, t.escuro].map((hex) => lab(vista(hex, visao))));
      vistas.forEach((a, i) => vistas.slice(0, i).forEach((b) => a.forEach((x) => b.forEach((y) => (menor = Math.min(menor, distancia(x, y)))))));
    }
    return menor;
  }

  it('as 7 primeiras cores ficam a 14,5 ou mais; as 10, a 11 ou mais', () => {
    expect(menorDistancia(7)).toBeGreaterThanOrEqual(14.5);
    expect(menorDistancia(10)).toBeGreaterThanOrEqual(11);
  });

  it('cada cor aparece no chão e na casa vazia, pelo caco ou pelo contorno (3:1)', () => {
    for (const t of cores) {
      const contra = (hex: string) => Math.min(contraste(hex, FUNDOS[tema].chao), contraste(hex, FUNDOS[tema].casa));
      expect(Math.max(contra(t.caco), contra(t.contorno))).toBeGreaterThanOrEqual(3);
    }
  });

  it('o símbolo aparece na peça (4:1)', () => {
    for (const t of cores) expect(contraste(t.simbolo, t.caco)).toBeGreaterThanOrEqual(4);
  });
});

it('tabuleiro.css tem os valores daqui, um por um', () => {
  const noCss = new Map([...css.matchAll(/--([cabot]\d): ([^;]+);/g)].map((m) => [m[1], m[2]]));
  const daqui = new Map<string, string>();
  CORES.forEach((_, cor) => {
    const claro = tonsDe(cor, 'claro');
    const escuro = tonsDe(cor, 'escuro');
    for (const [letra, tom] of [['c', 'caco'], ['a', 'claro'], ['b', 'escuro'], ['o', 'contorno'], ['t', 'simbolo']] as const) {
      daqui.set(`${letra}${cor}`, `light-dark(${claro[tom]}, ${escuro[tom]})`);
    }
  });
  expect(Object.fromEntries(noCss)).toEqual(Object.fromEntries(daqui));
});
