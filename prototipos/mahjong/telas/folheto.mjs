/**
 * A capa de folheto que a mesa vira quando fica limpa. Puro: recebe os desenhos na ordem em que saíram e devolve texto.
 * O último par sai grande, no meio; os outros são carimbados em volta, na ordem do jogo. Por isso cada folheto é único.
 * A cor do papel é a do nível (e o nível também vem escrito).
 *
 * folheto()     um SVG só, para guardar ou imprimir.
 * folhetoHTML() o mesmo papel com cada carimbo num elemento próprio, para a animação mexer só em transform e opacity.
 */
export const PAPEL = {
  facil: { claro: '#F3D98B', escuro: '#D9BC68', nome: 'Fácil', papel: 'amarelo' },
  medio: { claro: '#BFD9B4', escuro: '#9DBE93', nome: 'Médio', papel: 'verde' },
  dificil: { claro: '#F0B9AC', escuro: '#D99A8C', nome: 'Difícil', papel: 'rosa' },
};
const TINTA = '#211814', VERMELHO = '#9C2A14';
export const LARG = 200, ALT = 284;
const TOPO = 34, LINHA = 31.2;

/** Os lugares: três fileiras inteiras (uma em cima, duas embaixo), as laterais, e o vão do meio para o último desenho. */
export function lugares(n) {
  const [cols, w, lado] = n <= 26 ? [6, 27, 1] : [8, 21.5, 2];
  const total = cols * w, x0 = (LARG - total) / 2, celulas = [];
  const resto = Math.max(0, n - 8 * lado), fila = [0, 0, 0];
  // O que não divide por três vai primeiro para cima, depois para a última fileira.
  for (let k = 0; k < resto; k++) fila[[0, 2, 1][k % 3]]++;
  const inteira = (q, l) => { for (let c = 0; c < q; c++) celulas.push({ x: x0 + (c * total) / q, y: TOPO + l * LINHA, w: total / q, h: LINHA, larg: w }); };
  inteira(fila[0], 0);
  for (let l = 1; l <= 4; l++) for (let c = 0; c < cols; c++) if (c < lado || c >= cols - lado) celulas.push({ x: x0 + c * w, y: TOPO + l * LINHA, w, h: LINHA, larg: w });
  inteira(fila[1], 5); inteira(fila[2], 6);
  return { celulas: celulas.slice(0, n), meio: { x: x0 + lado * w, y: TOPO + LINHA, w: total - 2 * lado * w, h: 4 * LINHA } };
}

/** Onde cai cada carimbo, em unidades do papel. O giro pequeno é a mão de quem carimba. */
export function carimbos(desenhos) {
  const { celulas, meio } = lugares(desenhos.length - 1);
  const poe = (c, larg, f, giro) => {
    const h = Math.min(c.h * f, (larg / 0.8) * 0.98), w = h * 0.8;
    return { x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w, h, giro };
  };
  return [...celulas.map((c, k) => ({ svg: desenhos[k], ...poe(c, c.larg, 0.9, (((k * 37 + 11) % 9) - 4) * 0.9) })),
    { svg: desenhos.at(-1), ultimo: true, ...poe(meio, meio.w, 0.97, 0) }];
}

const cores = (cor) => `--tinta1:${TINTA};--tinta2:${TINTA};--tinta3:${TINTA};--tinta4:${TINTA};--face:${cor}`;

function papel(nivel, titulo, tema) {
  const p = PAPEL[nivel], cor = p[tema];
  // A moldura de dentes, como num bloco entalhado.
  const dente = (x, y, a) => `<path d="M0 0L7 0L3.5 5Z" transform="translate(${x} ${y}) rotate(${a})"/>`;
  let dentes = '';
  for (let k = 0; k < 26; k++) dentes += dente(9 + k * 7, 7.5, 0) + dente(16 + k * 7, ALT - 7.5, 180);
  for (let k = 0; k < 37; k++) dentes += dente(7.5, 19.5 + k * 7, -90) + dente(LARG - 7.5, 12.5 + k * 7, 90);
  return `<rect width="${LARG}" height="${ALT}" rx="2" fill="${cor}"/><rect x="5.5" y="5.5" width="${LARG - 11}" height="${ALT - 11}" fill="none" stroke="${TINTA}" stroke-width="2"/>
    <g fill="${TINTA}">${dentes}</g>
    <text x="${LARG / 2}" y="28" text-anchor="middle" font-size="12.5" font-weight="900" letter-spacing=".3" fill="${TINTA}">${titulo}</text>
    <text x="${LARG / 2}" y="${ALT - 18.5}" text-anchor="middle" font-size="9.5" font-weight="800" letter-spacing=".3" fill="${TINTA}">Mahjong · ${p.nome}</text>`;
}
const n1 = (v) => +v.toFixed(2);

/** desenhos: os miolos SVG (viewBox 64 x 80), na ordem. titulo: "23 de dezembro" ou "Jogo livre". */
export function folheto({ desenhos, nivel, titulo, tema = 'claro', rotulo = '' }) {
  return `<svg class="folheto" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARG} ${ALT}" style="${cores(PAPEL[nivel][tema])}" ${rotulo ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true"'}>${papel(nivel, titulo, tema)}
    ${carimbos(desenhos).map((c) => `<g transform="rotate(${c.giro} ${n1(c.x + c.w / 2)} ${n1(c.y + c.h / 2)})"${c.ultimo ? ` style="--tinta2:${VERMELHO}"` : ''}><svg x="${n1(c.x)}" y="${n1(c.y)}" width="${n1(c.w)}" height="${n1(c.h)}" viewBox="0 0 64 80">${c.svg}</svg></g>`).join('')}</svg>`;
}

export function folhetoHTML({ desenhos, nivel, titulo, tema = 'claro', rotulo = '' }) {
  const x = (v) => `${n1((v / LARG) * 100)}%`, y = (v) => `${n1((v / ALT) * 100)}%`;
  return `<div class="folheto" style="${cores(PAPEL[nivel][tema])}" ${rotulo ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true"'}><svg class="papel" viewBox="0 0 ${LARG} ${ALT}">${papel(nivel, titulo, tema)}</svg>${carimbos(desenhos).map((c) => `<span class="carimbo${c.ultimo ? ' ultimo' : ''}" style="left:${x(c.x)};top:${y(c.y)};width:${x(c.w)};height:${y(c.h)}${c.ultimo ? `;--tinta2:${VERMELHO}` : ''}"><svg viewBox="0 0 64 80" style="transform:rotate(${n1(c.giro)}deg)">${c.svg}</svg></span>`).join('')}</div>`;
}

/** A miniatura do mês: papel, fio e só o último desenho, que é o que se reconhece nesse tamanho. dia: 23 ou, no jogo livre, "23/12". */
export function miniatura({ desenho, nivel, tema = 'claro', dia }) {
  const cor = PAPEL[nivel][tema];
  return `<svg class="mini" viewBox="0 0 40 57" aria-hidden="true" style="${cores(cor)}"><rect width="40" height="57" rx="2" fill="${cor}"/><rect x="2" y="2" width="36" height="53" fill="none" stroke="${TINTA}" stroke-width="1.3"/><text x="20" y="14.5" text-anchor="middle" font-size="${String(dia).length > 2 ? 10 : 11.5}" font-weight="900" fill="${TINTA}">${dia}</text><svg x="6.500" y="17.500" width="27" height="34" viewBox="0 0 64 80">${desenho}</svg></svg>`;
}
