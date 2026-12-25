/**
 * A capa de folheto que a mesa vira quando fica limpa. Puro: recebe os ids dos desenhos, na ordem em que saíram,
 * e devolve o HTML. O último par sai grande, no meio; os outros são carimbados em volta, na ordem do jogo.
 *
 * O papel e cada carimbo são elementos próprios, para a festa mexer só em transform e opacity. As posições vão em
 * porcentagem: quem mostra decide a largura (o papel tem 200 × 284 de proporção). Os textos vêm do próprio jogo.
 */
import { desenhoPorId } from './desenhos';
import { hash32, mulberry32 } from './motor/aleatorio';
import { NIVEIS, type Nivel } from './motor/niveis';

export type Tema = 'claro' | 'escuro';

/** Os papéis que existem. Numa mesa antiga, a cor diz o nível. */
export const PAPEL: Readonly<Record<Nivel, Readonly<Record<Tema, string>>>> = {
  facil: { claro: '#F3D98B', escuro: '#D9BC68' },
  medio: { claro: '#BFD9B4', escuro: '#9DBE93' },
  dificil: { claro: '#F0B9AC', escuro: '#D99A8C' },
};
/** Médio e difícil guardam a cor deles. No fácil, que é o de toda mesa nova, cada partida tem a sua, tirada do id. */
export function corDoPapel({ id, nivel, tema }: { id?: string; nivel: Nivel; tema: Tema }): string {
  // O id vem do aparelho: o que não for texto simples não entra na conta.
  const sorteada = nivel === 'facil' && id ? NIVEIS[Math.floor(mulberry32(hash32(id.replace(/[^ -~]/g, '')))() * NIVEIS.length)] : nivel;
  return PAPEL[sorteada][tema];
}
const TINTA = '#211814';
/** O segundo tom, só no carimbo do meio. */
const VERMELHO = '#9C2A14';
/** Um desenho que esta versão do jogo não conhece. */
const LISO = '<rect x="9" y="11" width="46" height="58" rx="6" fill="var(--tinta1)"/>';

export const LARGURA = 200;
export const ALTURA = 284;
const TOPO = 34;
const LINHA = 31.2;

interface Vao {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** O espaço de `n` carimbos: três fileiras inteiras (uma em cima, duas embaixo), as laterais, e o vão do meio. */
function lugares(n: number): { vaos: Vao[]; larguraDoCarimbo: number; meio: Vao } {
  const [colunas, w, lado] = n <= 26 ? [6, 27, 1] : [8, 21.5, 2];
  const total = colunas * w;
  const x0 = (LARGURA - total) / 2;
  const vaos: Vao[] = [];
  // O que não divide por três vai primeiro para cima, depois para a última fileira.
  const fila = [0, 0, 0];
  for (let k = 0; k < n - 8 * lado; k++) fila[[0, 2, 1][k % 3]]++;
  const inteira = (quantos: number, linha: number) => {
    for (let c = 0; c < quantos; c++) vaos.push({ x: x0 + (c * total) / quantos, y: TOPO + linha * LINHA, w: total / quantos, h: LINHA });
  };
  inteira(fila[0], 0);
  for (let linha = 1; linha <= 4; linha++) {
    for (let c = 0; c < colunas; c++) {
      if (c < lado || c >= colunas - lado) vaos.push({ x: x0 + c * w, y: TOPO + linha * LINHA, w, h: LINHA });
    }
  }
  inteira(fila[1], 5);
  inteira(fila[2], 6);
  return { vaos: vaos.slice(0, n), larguraDoCarimbo: w, meio: { x: x0 + lado * w, y: TOPO + LINHA, w: total - 2 * lado * w, h: 4 * LINHA } };
}

export interface Carimbo extends Vao {
  svg: string;
  /** Graus: a mão de quem carimba. */
  giro: number;
  ultimo: boolean;
}

const gravura = (id: string) => desenhoPorId(id)?.svg ?? LISO;

/** Onde cai cada carimbo, em unidades do papel. */
export function carimbos(ids: readonly string[]): Carimbo[] {
  if (!ids.length) return [];
  const { vaos, larguraDoCarimbo, meio } = lugares(ids.length - 1);
  const por = (id: string, vao: Vao, largura: number, folga: number, giro: number, ultimo: boolean): Carimbo => {
    const h = Math.min(vao.h * folga, (largura / 0.8) * 0.98);
    const w = h * 0.8;
    return { svg: gravura(id), x: vao.x + (vao.w - w) / 2, y: vao.y + (vao.h - h) / 2, w, h, giro, ultimo };
  };
  return [
    ...vaos.map((vao, k) => por(ids[k], vao, larguraDoCarimbo, 0.9, (((k * 37 + 11) % 9) - 4) * 0.9, false)),
    por(ids[ids.length - 1], meio, meio.w, 0.97, 0, true),
  ];
}

/** Tudo numa tinta só, sobre a cor do papel. */
const cores = (papel: string) => `--tinta1:${TINTA};--tinta2:${TINTA};--face:${papel}`;
const curto = (v: number) => +v.toFixed(2);

function papel(titulo: string, mesa: string | undefined, cor: string): string {
  // A moldura de dentes, como num bloco entalhado.
  const dente = (x: number, y: number, graus: number) => `<path d="M0 0L7 0L3.5 5Z" transform="translate(${x} ${y}) rotate(${graus})"/>`;
  let dentes = '';
  for (let k = 0; k < 26; k++) dentes += dente(9 + k * 7, 7.5, 0) + dente(16 + k * 7, ALTURA - 7.5, 180);
  for (let k = 0; k < 37; k++) dentes += dente(7.5, 19.5 + k * 7, -90) + dente(LARGURA - 7.5, 12.5 + k * 7, 90);
  const linha = (y: number, letra: number, peso: number, texto: string) =>
    `<text x="${LARGURA / 2}" y="${y}" text-anchor="middle" font-size="${letra}" font-weight="${peso}" letter-spacing=".3" fill="${TINTA}">${texto}</text>`;
  return (
    `<rect width="${LARGURA}" height="${ALTURA}" rx="2" fill="${cor}"/>` +
    `<rect x="5.5" y="5.5" width="${LARGURA - 11}" height="${ALTURA - 11}" fill="none" stroke="${TINTA}" stroke-width="2"/>` +
    `<g fill="${TINTA}">${dentes}</g>` +
    linha(28, 12.5, 900, titulo) +
    linha(ALTURA - 18.5, 9.5, 800, mesa ? `Mahjong · ${mesa}` : 'Mahjong')
  );
}

export interface PedidoDeFolheto {
  /** O da partida: sorteia a cor do papel. */
  id?: string;
  /** Os ids dos desenhos, na ordem em que os pares saíram. */
  desenhos: readonly string[];
  nivel: Nivel;
  /** "23 de dezembro" ou "Jogo livre". */
  titulo: string;
  /** O nome da formação, no pé. */
  mesa?: string;
  tema: Tema;
  /** O que o leitor de tela diz. Sem ele, o folheto é enfeite. */
  rotulo?: string;
}

export function folheto({ id, desenhos, nivel, titulo, mesa, tema, rotulo }: PedidoDeFolheto): string {
  const cor = corDoPapel({ id, nivel, tema });
  const emX = (v: number) => `${curto((v / LARGURA) * 100)}%`;
  const emY = (v: number) => `${curto((v / ALTURA) * 100)}%`;
  const batidos = carimbos(desenhos).map((c) => {
    const estilo = `left:${emX(c.x)};top:${emY(c.y)};width:${emX(c.w)};height:${emY(c.h)}${c.ultimo ? `;--tinta2:${VERMELHO}` : ''}`;
    return (
      `<span class="mj-carimbo${c.ultimo ? ' mj-ultimo' : ''}" style="${estilo}">` +
      `<svg viewBox="0 0 64 80" style="transform:rotate(${curto(c.giro)}deg)">${c.svg}</svg></span>`
    );
  });
  return (
    `<div class="mj-folheto" style="${cores(cor)}" ${rotulo ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true"'}>` +
    `<svg class="mj-papel" viewBox="0 0 ${LARGURA} ${ALTURA}">${papel(titulo, mesa, cor)}</svg>${batidos.join('')}</div>`
  );
}

/** A miniatura do mês: papel, fio e só o último desenho, que é o que se reconhece nesse tamanho. `dia`: "23" ou "23/12". */
export function miniatura({ id, desenhos, nivel, tema, dia }: Pick<PedidoDeFolheto, 'id' | 'desenhos' | 'nivel' | 'tema'> & { dia: string }): string {
  const cor = corDoPapel({ id, nivel, tema });
  return (
    `<svg class="mj-mini" viewBox="0 0 40 57" aria-hidden="true" style="${cores(cor)}"><rect width="40" height="57" rx="2" fill="${cor}"/>` +
    `<rect x="2" y="2" width="36" height="53" fill="none" stroke="${TINTA}" stroke-width="1.3"/>` +
    `<text x="20" y="14.5" text-anchor="middle" font-size="${dia.length > 2 ? 10 : 11.5}" font-weight="900" fill="${TINTA}">${dia}</text>` +
    `<svg x="6.5" y="17.5" width="27" height="34" viewBox="0 0 64 80">${desenhos.length ? gravura(desenhos[desenhos.length - 1]) : ''}</svg></svg>`
  );
}
