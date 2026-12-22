// Gera mesa.svg (imagem estática da mesa de duplas, 360×780) a partir das MESMAS funções de
// desenho do mesa.html (bloco <script id="desenho">), para a imagem do documento não divergir
// do protótipo.  Uso:  node prototipos/truco/gerar-mesa-svg.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(aqui, 'mesa.html'), 'utf8');
const bloco = html.match(/<script id="desenho">([\s\S]*?)<\/script>/)[1];
const D = new Function(bloco.replace(/if \(typeof module[^\n]*\n?/, '') + '\nreturn D;')();
const { C, FONTE, FONTE_GIZ } = D;

const g = (x, y, r, inner) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}">${inner}</g>`;
const manilha = 'K';

// --- fundo: azulejo e a mesa no estilo padrão, feltro verde com borda de madeira ---
// (no mesa.html o painel troca para madeira; verso e lousa seguem o estilo pelas variáveis CSS)
const fundo = `
  <defs>
    <pattern id="azulejo" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="${C.azulejo}"/><path d="M0 0.5 H32 M0.5 0 V32" stroke="#174A40" stroke-width="1"/></pattern>
    <radialGradient id="feltro" cx="50%" cy="45%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
    <filter id="brilho" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".4"/></filter>
  </defs>
  <rect width="360" height="780" fill="url(#azulejo)"/>
  <rect x="6" y="68" width="348" height="706" rx="22" fill="${C.feltro}"/>
  <rect x="6" y="68" width="348" height="706" rx="22" fill="url(#feltro)"/>
  <rect x="9" y="71" width="342" height="700" rx="19" fill="none" stroke="${C.bordaFeltro}" stroke-width="6"/>`;

// --- topo ---
const topo = g(6, 6, 0, D.lousa({ dupla: 'azul', nome: 'Ana·Bia', num: 7 }, { dupla: 'laranja', nome: 'Caio·Duda', num: 4 })) +
  `<rect x="226" y="16" width="70" height="34" rx="17" fill="#0B2A24" stroke="#2B5C51" stroke-width="1.5"/>` +
  `<text x="261" y="38" text-anchor="middle" font-family="${FONTE}" font-weight="800" font-size="15" fill="${'#C9BBA6'}">Vale 1</text>` +
  `<g fill="${C.giz}"><circle cx="332" cy="25" r="2.6"/><circle cx="332" cy="34" r="2.6"/><circle cx="332" cy="43" r="2.6"/></g>` +
  // selo de quem assiste, sempre à vista (design [6] e [15])
  `<rect x="230" y="82" width="118" height="28" rx="14" fill="#0000005C" stroke="#C9BBA655" stroke-width="1.5"/>` +
  g(235, 86, 0, D.cara('olhos', 20)) +
  `<text x="259" y="101" font-family="${FONTE}" font-weight="700" font-size="14" fill="#C9BBA6">1 assistindo</text>`;

// --- lugares ---
function lugar(x, yTopo, nome, dupla, cartas, vez) {
  const cor = D.COR_DUPLA[dupla], cy = yTopo + 23;
  const larg = nome.length * 9 + 16;
  let s = vez ? `<circle cx="${x}" cy="${cy}" r="29" fill="none" stroke="${C.giz}" stroke-width="2.5"/>` : '';
  s += `<circle cx="${x}" cy="${cy}" r="23" fill="#1F150C" stroke="${cor}" stroke-width="3"/>` +
    `<text x="${x}" y="${cy + 7.5}" text-anchor="middle" font-family="${FONTE}" font-weight="900" font-size="21" fill="${C.texto || '#F2F0E6'}">${nome[0]}</text>` +
    D.forma(dupla, 12, x - larg / 2, yTopo + 52) +
    `<text x="${x - larg / 2 + 16}" y="${yTopo + 63}" font-family="${FONTE}" font-weight="700" font-size="16" fill="${cor}">${nome}</text>`;
  for (let i = 0; i < cartas; i++) s += D.verso({ w: 16, x: x - (cartas * 19 - 3) / 2 + i * 19, y: yTopo + 70 });
  return s;
}
const lugares = lugar(180, 80, 'Bia', 'azul', 2, false) + lugar(44, 262, 'Duda', 'laranja', 2, false) + lugar(316, 262, 'Caio', 'laranja', 2, false);

// --- cartas na mesa (anel de 4 px na cor da dupla, POR FORA da carta) ---
function naMesa(c, x, y, r, dupla, ehManilha) {
  const cor = D.COR_DUPLA[dupla];
  const glow = ehManilha ? `<rect x="-8" y="-8" width="80" height="106" rx="12" fill="${C.mostarda}" opacity=".55" filter="url(#brilho)"/>` : '';
  return g(x, y, r, g(-32, -45, 0,
    glow + `<rect x="-2" y="-2" width="68" height="94" rx="7" fill="none" stroke="${cor}" stroke-width="4"/>` +
    `<g filter="url(#sombra)">${D.carta(c, { w: 64, manilha: ehManilha })}</g>`));
}
const mesa = naMesa({ v: '2', n: 'e' }, 118, 322, 7, 'laranja', false) +
  naMesa({ v: '5', n: 'o' }, 242, 318, -7, 'laranja', false) +
  naMesa({ v: 'K', n: 'c' }, 180, 262, 4, 'azul', true);

// --- vira, manilha, vazas ---
const vira = `<g filter="url(#sombra)">${D.carta({ v: 'J', n: 'e' }, { w: 54, x: 16, y: 396 })}</g>` +
  `<rect x="8" y="476" width="112" height="26" rx="13" fill="${C.mostarda}"/>` +
  `<svg x="16" y="482" width="14" height="14" viewBox="0 0 24 24">${D.roseta(12, 12, 10)}</svg>` +
  `<text x="35" y="494" font-family="${FONTE}" font-weight="800" font-size="14" fill="${C.tinta}">Manilha: ${manilha}</text>` +
  [0, 1, 2].map(i => `<rect x="${80 + i * 32}" y="440" width="26" height="26" rx="6" fill="#00000033" stroke="#C9BBA655" stroke-width="1.5"/>` +
    `<text x="${93 + i * 32}" y="458" text-anchor="middle" font-family="${FONTE}" font-weight="900" font-size="16" fill="#C9BBA6">·</text>`).join('');

// --- vez, mão escondida, barra do polegar ---
const vez = `<text x="180" y="527" text-anchor="middle" font-family="${FONTE_GIZ}" font-weight="700" font-size="18" fill="${C.giz}">Sua vez</text>` +
  `<path d="M146 533 Q180 535 214 532" stroke="${C.giz}" stroke-width="2" fill="none"/>`;
const mao = [[98, 618, -6], [180, 612, 0], [262, 618, 6]].map(([x, y, r]) =>
  g(x, y, r, `<g filter="url(#sombra)">${D.verso({ w: 100, x: -50, y: -70 })}</g>` +
    `<rect x="-52" y="-72" width="104" height="144" rx="10" fill="none" stroke="${C.giz}" stroke-opacity=".5" stroke-width="2"/>`)).join('') +
  `<rect x="112" y="637" width="136" height="26" rx="13" fill="#1B1B1BD9"/>` +
  `<text x="180" y="655" text-anchor="middle" font-family="${FONTE_GIZ}" font-weight="700" font-size="16" fill="${C.giz}">Segure para ver</text>`;
const barra = `<circle cx="43" cy="739" r="27" fill="${C.tinta}" stroke="#C9BBA680" stroke-width="2"/>` + g(23, 719, 0, D.cara('rindo', 40)) +
  `<circle cx="305" cy="733" r="36" fill="none" stroke="${C.giz}" stroke-opacity=".18" stroke-width="5"/>` +
  `<circle cx="305" cy="736" r="34" fill="#8A6A12"/><circle cx="305" cy="733" r="34" fill="${C.mostarda}"/>` +
  g(278, 722, 0, D.palavraSVG('TRUCO!', 54, C.tinta));

// --- um tomate a caminho do Caio (o arremesso passa POR BAIXO das cartas) ---
const tomate = `<path d="M180 700 Q300 420 316 300" stroke="${C.giz}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 7" fill="none"/>` +
  g(286, 420, 25, g(-17, -17, 0, D.obj('tomate', 34)));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 780" width="360" height="780" role="img" aria-labelledby="t">
  <title id="t">Truco: a mesa de duplas num celular em pé (protótipo)</title>
${fundo}
${topo}
${lugares}
${tomate}
${mesa}
${vira}
${vez}
${mao}
${barra}
</svg>
`;
writeFileSync(join(aqui, 'mesa.svg'), svg);
console.log('mesa.svg gerado:', svg.length, 'bytes');
