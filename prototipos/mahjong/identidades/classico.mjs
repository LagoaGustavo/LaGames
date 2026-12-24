// Peças clássicas redesenhadas: 36 faces (27 de naipe, 4 ventos, 5 honras).
// Cada svg é o miolo para viewBox="0 0 64 80"; as cores vêm só de var(--...).

export const id = 'classico';
export const nome = 'Clássico';

export const temas = {
  claro: {
    fundo: '#e9efe9', mesa: '#cfdcd2', texto: '#1c2b33',
    face: '#fdf9ef', borda: '#cdbf9f', lado: '#2f7d68', sombra: '#7d9187',
    tinta1: '#1f3a5f', tinta2: '#b8322a', tinta3: '#1d7549', tinta4: '#b06e08',
  },
  escuro: {
    fundo: '#10161c', mesa: '#18222a', texto: '#e8edf2',
    face: '#2b3541', borda: '#56657a', lado: '#3c9079', sombra: '#070a0d',
    tinta1: '#dce6f3', tinta2: '#ff8b79', tinta3: '#6ed6a2', tinta4: '#f3c355',
  },
};

const T1 = 'var(--tinta1)', T2 = 'var(--tinta2)', T3 = 'var(--tinta3)', T4 = 'var(--tinta4)', F = 'var(--face)';
const r1 = (n) => Math.round(n * 10) / 10;

// Algarismos nossos, em linha, numa caixa de 10 x 14.
const ALGARISMOS = {
  1: 'M1.5 3.5 L6 0 L6 14',
  2: 'M0.5 3.6 C0.5 -1.2 9.5 -1.2 9.5 4 C9.5 7.5 3 10 0.5 14 L10 14',
  3: 'M1 0 L9 0 L4.5 5.5 C11.5 5.5 11.5 14 4.5 14 C2.5 14 1 13.2 0 11.7',
  4: 'M7.2 14 L7.2 0 L0 10 L10.4 10',
  5: 'M9 0 L1.8 0 L1 6.2 C3 4.4 10 4 10 9.2 C10 14.8 3 15.2 0 12',
  6: 'M8 0 C4 2 0.3 6 0.3 9.5 C0.3 15.5 9.8 15.5 9.8 9.5 C9.8 4.5 2.5 4 0.6 8.5',
  7: 'M0 0 L10 0 C6.5 4.5 4.5 9 4 14',
  8: 'M5 6.4 C0 6.4 0 0 5 0 C10 0 10 6.4 5 6.4 C-1.5 6.4 -1.5 14 5 14 C11.5 14 11.5 6.4 5 6.4 Z',
  9: 'M2 14 C6 12 9.7 8 9.7 4.5 C9.7 -1.5 0.2 -1.5 0.2 4.5 C0.2 9.5 7.5 10 9.4 5.5',
};
function algarismo(n, x, y, escala, traco, cor) {
  let i = 0;
  const d = ALGARISMOS[n].replace(/-?\d+(\.\d+)?/g, (v) => r1(v * escala + (i++ % 2 ? y : x)));
  return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const canto = (n, cor = T1) => algarismo(n, 7, 6.8, 0.95, 3.4, cor);

const disco = (x, y, r, cor) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`;
const aro = (x, y, r, cor, traco = 4) => `<circle cx="${x}" cy="${y}" r="${r - traco / 2}" fill="none" stroke="${cor}" stroke-width="${traco}"/>`;
const alvo = (x, y, r, cor) => aro(x, y, r, cor, 4.5) + disco(x, y, r - 8.5, cor);

const linha = (x1, y1, x2, y2, cor, traco) =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round"/>`;
// Vara de bambu: haste arredondada com o nó aberto no meio.
function vara(x1, y1, x2, y2, cor, traco = 9) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, c = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / c, uy = (y2 - y1) / c, k = traco / 2 + 1;
  return linha(x1, y1, x2, y2, cor, traco) +
    `<path d="M${r1(mx - uy * k)} ${r1(my + ux * k)} L${r1(mx + uy * k)} ${r1(my - ux * k)}" stroke="${F}" stroke-width="3"/>`;
}
const emPe = (x, y1, y2, cor, traco = 9) => vara(x, y1 + traco / 2, x, y2 - traco / 2, cor, traco);

const circulos = [
  aro(33, 49, 25.5, T1, 5) + [0, 60, 120, 180, 240, 300].map((a) => {
    const t = (a - 90) * Math.PI / 180;
    return disco(r1(33 + 10.5 * Math.cos(t)), r1(49 + 10.5 * Math.sin(t)), 5.6, T2);
  }).join('') + disco(33, 49, 3.5, T2),
  alvo(43, 22, 15.5, T3) + alvo(21, 58, 15.5, T1),
  alvo(38, 21, 13, T1) + alvo(18, 60, 12.5, T2) + alvo(46, 60, 12.5, T3),
  alvo(18, 37, 12, T1) + alvo(46, 37, 12, T3) + alvo(18, 63, 12, T3) + alvo(46, 63, 12, T1),
  aro(14.5, 34, 9.5, T1) + aro(49.5, 34, 9.5, T1) + disco(32, 49.5, 10, T2) + aro(14.5, 65, 9.5, T1) + aro(49.5, 65, 9.5, T1),
  [13.5, 32, 50.5].map((x) => disco(x, 37, 8, T3) + aro(x, 63, 8.5, T2)).join(''),
  [[22.5, 33], [41.5, 33], [13, 49.5], [51, 49.5], [22.5, 66], [41.5, 66]].map(([x, y]) => disco(x, y, 8, T1)).join('') + aro(32, 49.5, 8.5, T2),
  [31.5, 49.5, 67.5].map((y, i) => (i === 1 ? [22.5, 41.5] : [13, 32, 51]).map((x) => aro(x, y, 8, T1)).join('')).join(''),
  [31.5, 49.5, 67.5].map((y, i) => [13, 32, 51].map((x) => (i === 1 ? disco : aro)(x, y, 8, [T3, T2, T1][i])).join('')).join(''),
];

// O 1 de bambus é um tucano pousado na vara.
const tucano =
  linha(10, 67, 54, 67, T3, 9) +
  `<path d="M20 75 L10 75 L15 56 C12 40 15 23 29 22 C40 22 44 31 42 41 C40 53 33 62 24 63 Z" fill="${T1}" stroke="${F}" stroke-width="3" paint-order="stroke"/>` +
  `<path d="M37 24 C52 20 61 31 57 48 C54 41 48 40 39 42 C36 37 35 30 37 24 Z" fill="${T4}" stroke="${F}" stroke-width="3" paint-order="stroke"/>` +
  disco(28, 32, 3.6, F);

const bambus = [
  tucano,
  emPe(21, 25, 75, T3, 12) + emPe(43, 25, 75, T3, 12),
  emPe(32, 7, 38, T2, 11) + emPe(19, 44, 75, T3, 11) + emPe(45, 44, 75, T3, 11),
  [19, 45].map((x) => emPe(x, 26, 48, T3, 11) + emPe(x, 53, 75, T1, 11)).join(''),
  [17, 47].map((x) => linha(x, 30, x, 37, T3, 10) + linha(x, 64, x, 70, T3, 10)).join('') + vara(12, 50.5, 52, 50.5, T2, 10),
  [13, 32, 51].map((x) => emPe(x, 25, 48, T3, 10) + emPe(x, 52, 75, T1, 10)).join(''),
  vara(28, 14, 54, 14, T2, 10) + [13, 32, 51].map((x) => emPe(x, 26, 48, T3, 10) + emPe(x, 53, 75, T3, 10)).join(''),
  `<path d="M10 44 L21 28 L32 44 L43 28 L54 44" fill="none" stroke="${T3}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="M10 55 L21 71 L32 55 L43 71 L54 55" fill="none" stroke="${T1}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
  [[13, T2], [32, T3], [51, T1]].map(([x, c]) => [29.5, 47.5, 65.5].map((y) => linha(x, y, x, y + 5, c, 9)).join('')).join(''),
];

const onda = `<path d="M8 69 C12 62 18 62 22 67 C26 72 30 72 34 67 C38 62 42 62 46 67 C49 71 53 71 56 66" fill="none" stroke="${T1}" stroke-width="5" stroke-linecap="round"/>`;
const ondas = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => algarismo(n, n === 1 ? 19 : 17, 11, 3, 8.5, T2) + onda);

// Ventos: gota cheia cuja ponta mostra a direção, com a letra vazada.
const gota = (giro) => `<path transform="rotate(${giro} 32 40)" d="M32 12.5 L47.4 31 A20.5 20.5 0 1 1 16.6 31 Z" fill="${T1}"/>`;
const letra = (d) => `<path d="${d}" fill="none" stroke="${F}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;

const ventos = [
  ['norte', 'Vento Norte', gota(0) + letra('M24.5 53.5 L24.5 35 L39.5 53.5 L39.5 35')],
  ['sul', 'Vento Sul', gota(180) + letra('M39.5 28 C35 23.5 24.5 24 24.5 30.5 C24.5 37.5 39.5 34 39.5 41 C39.5 47.5 28.5 47.5 24.5 43')],
  ['leste', 'Vento Leste', gota(90) + letra('M22.5 30 L22.5 49.5 L35 49.5')],
  ['oeste', 'Vento Oeste', gota(270) + '<ellipse cx="36.5" cy="40" rx="8.5" ry="11" fill="none" stroke="' + F + '" stroke-width="6"/>'],
];

const estrela = Array.from({ length: 10 }, (_, i) => {
  const t = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? 12 : 26;
  return `${r1(32 + r * Math.cos(t))} ${r1(42 + r * Math.sin(t))}`;
}).join(' L');

const honras = [
  ['lua', 'Lua', `<path d="M36.4 13.5 A28 28 0 1 0 57.0 51.5 A22 22 0 1 1 36.4 13.5 Z" fill="${T1}"/>`],
  ['estrela', 'Estrela', `<path d="M${estrela} Z" fill="${T4}" stroke="${T4}" stroke-width="5" stroke-linejoin="round"/>`],
  ['montanha', 'Montanha', `<path d="M7 68 L27 22 L38 44 L43 36 L57 68 Z" fill="${T1}" stroke="${T1}" stroke-width="4" stroke-linejoin="round"/><path d="M14 47 L22 39 L27 45 L33 38 L40 45" fill="none" stroke="${F}" stroke-width="3.5"/>` + disco(48, 19, 8, T2)],
  ['flor', 'Flor', linha(32, 44, 32, 71, T3, 6) + `<path d="M32 70 C32 58 42 52 54 53 C54 65 44 71 32 70 Z" fill="${T3}"/><path d="M12 12 L23 21 L32 8 L41 21 L52 12 C56 34 48 46 32 46 C16 46 8 34 12 12 Z" fill="${T2}"/>`],
  ['folha', 'Folha', `<path d="M55 8 C22 7 4 27 13 61 C46 67 60 43 55 8 Z" fill="${T3}"/><path d="M43 23 L15 59" stroke="${F}" stroke-width="4" stroke-linecap="round"/><path d="M14 60 L8 72" stroke="${T3}" stroke-width="5" stroke-linecap="round"/>`],
];

const naipe = (pref, titulo, lista, comCanto) => lista.map((svg, i) => ({
  id: `${pref}-${i + 1}`,
  nome: `${i + 1} de ${titulo}`,
  svg: (comCanto ? canto(i + 1) : '') + svg,
}));

export const desenhos = [
  ...naipe('circulo', 'Círculos', circulos, true),
  ...naipe('bambu', 'Bambus', bambus, true),
  ...naipe('onda', 'Ondas', ondas, false),
  ...ventos.map(([i, n, svg]) => ({ id: `vento-${i}`, nome: n, svg })),
  ...honras.map(([i, n, svg]) => ({ id: `honra-${i}`, nome: n, svg })),
];
