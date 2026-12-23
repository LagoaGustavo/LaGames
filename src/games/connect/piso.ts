/**
 * O desenho do piso, em texto SVG. Cada casa mede 100 × 100. Um caminho é uma faixa de cacos: 3 ou 4
 * por casa, com trincas que continuam na casa seguinte. As contas só dependem da casa, então o mesmo
 * tabuleiro sai sempre igual, e dá para redesenhar uma casa sem mexer nas outras.
 */
import { ligado, pecasDe } from './gesto';
import { nomeDaCor } from './motor/cores';
import { faseDe, type Caminho, type Fase, type Par } from './motor/geometria';
import { SIMBOLOS } from './paleta';

/** A sobra em volta das casas, dentro do desenho. */
export const MARGEM = 6;
/** Metade do vão entre dois caminhos. */
const RECUO = 4;
/** Dois cacos vizinhos se sobrepõem isto, para não aparecer uma linha entre eles. */
const EMENDA = 0.4;
/** Quanto os cantos são cortados. */
const CORTE = 13;

const NORTE = 1;
const LESTE = 2;
const SUL = 4;
const OESTE = 8;

/** O que há numa casa com piso. */
export interface CasaDoPiso {
  cor: number;
  /** Os lados por onde o caminho continua (soma de NORTE, LESTE, SUL e OESTE). */
  lados: number;
  peca: boolean;
  /** O par desta cor está ligado. */
  ligado: boolean;
  /** Leva um símbolo leve: só no meio de um par ligado, de três em três casas. */
  simbolo: boolean;
}

function ladoPara(n: number, de: number, para: number): number {
  if (para === de - n) return NORTE;
  if (para === de + 1) return LESTE;
  return para === de + n ? SUL : OESTE;
}

/** O que há em cada casa; null = vazia. */
export function mapaDoPiso(fase: Fase, caminhos: readonly Caminho[]): (CasaDoPiso | null)[] {
  const { n } = fase;
  const mapa: (CasaDoPiso | null)[] = Array.from({ length: n * n }, () => null);
  const pecas = pecasDe(fase);
  for (const [casa, cor] of pecas) mapa[casa] = { cor, lados: 0, peca: true, ligado: false, simbolo: false };
  caminhos.forEach((c, cor) => {
    const completo = ligado(fase, cor, c);
    c.forEach((casa, j) => {
      let lados = 0;
      if (j > 0) lados |= ladoPara(n, casa, c[j - 1]);
      if (j < c.length - 1) lados |= ladoPara(n, casa, c[j + 1]);
      const peca = pecas.has(casa);
      mapa[casa] = { cor, lados, peca, ligado: completo, simbolo: !peca && completo && j % 3 === 2 && j < c.length - 2 };
    });
  });
  return mapa;
}

/** Duas casas com a mesma chave têm o mesmo desenho e o mesmo texto. */
export function chaveDaCasa(casa: CasaDoPiso | null): string {
  return casa ? `${casa.cor},${casa.lados},${casa.peca ? 1 : 0},${casa.ligado ? 1 : 0},${casa.simbolo ? 1 : 0}` : '';
}

/* ------------------------------------------------------------------ Os cacos */

type Ponto = readonly [x: number, y: number];

/** Um número de 0 a 1 que depende só de `a` e `b`: a irregularidade da trinca é sempre a mesma. */
function acaso(a: number, b: number): number {
  let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const linha = (pontos: readonly Ponto[]) => `M${pontos.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
const xDa = (n: number, i: number) => (i % n) * 100;
const yDa = (n: number, i: number) => Math.floor(i / n) * 100;

interface Partes {
  /** Cada caco: a variável do tom ("c3", "a3", "b3") e o contorno. */
  cacos: { tom: string; d: string }[];
  /** A linha só nos lados por onde o caminho não continua. */
  contorno: string;
}

function partesDaCasa(n: number, i: number, casa: CasaDoPiso): Partes {
  const x = xDa(n, i);
  const y = yDa(n, i);
  const norte = (casa.lados & NORTE) > 0;
  const leste = (casa.lados & LESTE) > 0;
  const sul = (casa.lados & SUL) > 0;
  const oeste = (casa.lados & OESTE) > 0;
  const x0 = x + (oeste ? -EMENDA : RECUO);
  const x1 = x + 100 + (leste ? EMENDA : -RECUO);
  const y0 = y + (norte ? -EMENDA : RECUO);
  const y1 = y + 100 + (sul ? EMENDA : -RECUO);

  // Os cantos, no sentido do relógio. Só é cortado o que não encosta em nenhuma continuação.
  const no: Ponto[] = norte || oeste ? [[x0, y0]] : [[x0, y0 + CORTE], [x0 + CORTE, y0]];
  const ne: Ponto[] = norte || leste ? [[x1, y0]] : [[x1 - CORTE, y0], [x1, y0 + CORTE]];
  const se: Ponto[] = sul || leste ? [[x1, y1]] : [[x1, y1 - CORTE], [x1 - CORTE, y1]];
  const so: Ponto[] = sul || oeste ? [[x0, y1]] : [[x0 + CORTE, y1], [x0, y1 - CORTE]];

  const cacos: Partes['cacos'] = [];
  if (casa.peca) {
    cacos.push({ tom: `c${casa.cor}`, d: `${linha([...no, ...ne, ...se, ...so])}Z` });
  } else {
    // Onde a trinca encosta em cada lado: a conta é a mesma vista da casa vizinha.
    const meioN: Ponto = [x + 30 + 40 * acaso(i, 1), y0];
    const meioS: Ponto = [x + 30 + 40 * acaso(i + n, 1), y1];
    const meioO: Ponto = [x0, y + 30 + 40 * acaso(i, 2)];
    const meioL: Ponto = [x1, y + 30 + 40 * acaso(i + 1, 2)];
    const centro: Ponto = [x + 36 + 28 * acaso(i, 3), y + 36 + 28 * acaso(i, 4)];
    const quartos: Ponto[][] = [
      [...no, meioN, centro, meioO],
      [meioN, ...ne, meioL, centro],
      [centro, meioL, ...se, meioS],
      [meioO, centro, meioS, ...so],
    ];
    quartosJuntos(quartos, Math.floor(acaso(i, 5) * 7), { no, ne, se, so, meioN, meioL, meioS, meioO, centro }).forEach((pontos, j) => {
      const tom = 'cab'[Math.floor(acaso(i, 10 + j) * 3)];
      cacos.push({ tom: `${tom}${casa.cor}`, d: `${linha(pontos)}Z` });
    });
  }

  const ultimo = (canto: readonly Ponto[]) => canto[canto.length - 1];
  const linhas: (readonly Ponto[])[] = [];
  if (!norte) linhas.push([ultimo(no), ne[0]]);
  if (ne.length > 1) linhas.push(ne);
  if (!leste) linhas.push([ultimo(ne), se[0]]);
  if (se.length > 1) linhas.push(se);
  if (!sul) linhas.push([ultimo(se), so[0]]);
  if (so.length > 1) linhas.push(so);
  if (!oeste) linhas.push([ultimo(so), no[0]]);
  if (no.length > 1) linhas.push(no);
  return { cacos, contorno: linhas.map(linha).join('') };
}

interface Pontos {
  no: Ponto[];
  ne: Ponto[];
  se: Ponto[];
  so: Ponto[];
  meioN: Ponto;
  meioL: Ponto;
  meioS: Ponto;
  meioO: Ponto;
  centro: Ponto;
}

/** Em 3 de cada 7 casas, dois cacos vizinhos são um só: o piso fica menos regular. */
function quartosJuntos(q: Ponto[][], variante: number, p: Pontos): Ponto[][] {
  switch (variante) {
    case 0:
      return [[...p.no, p.meioN, p.centro, p.meioS, ...p.so], q[1], q[2]];
    case 1:
      return [[...p.no, ...p.ne, p.meioL, p.centro, p.meioO], q[2], q[3]];
    case 2:
      return [q[0], q[3], [p.meioN, ...p.ne, ...p.se, p.meioS, p.centro]];
    default:
      return q;
  }
}

function svgDoCaco(cor: string, d: string, peca: boolean): string {
  return `<path${peca ? '' : ' class="cn-p-caco"'} fill="var(--${cor})" d="${d}"/>`;
}

const svgDoContorno = (cor: number, d: string) => `<path class="cn-p-borda" stroke="var(--o${cor})" d="${d}"/>`;

/** O friso e o símbolo da peça, ou o símbolo leve do caminho. */
function svgDoSimbolo(n: number, i: number, casa: CasaDoPiso): string {
  const x = xDa(n, i);
  const y = yDa(n, i);
  const desenho = `fill="var(--t${casa.cor})" fill-rule="evenodd" d="${SIMBOLOS[casa.cor]}"`;
  if (casa.peca) {
    return (
      `<rect class="cn-p-friso" x="${x + 13}" y="${y + 13}" width="74" height="74" rx="9" stroke="var(--t${casa.cor})"/>` +
      `<path transform="translate(${x + 21.5} ${y + 21.5}) scale(2.375)" ${desenho}/>`
    );
  }
  return casa.simbolo ? `<path opacity=".55" transform="translate(${x + 32} ${y + 32}) scale(1.5)" ${desenho}/>` : '';
}

/** O que vai dentro de uma casa; vazia: nada. */
export function svgDaCasa(n: number, i: number, casa: CasaDoPiso | null): string {
  if (!casa) return '';
  const { cacos, contorno } = partesDaCasa(n, i, casa);
  return cacos.map((c) => svgDoCaco(c.tom, c.d, casa.peca)).join('') + svgDoContorno(casa.cor, contorno) + svgDoSimbolo(n, i, casa);
}

/** Uma peça sozinha, num quadro de 100 × 100. */
export function svgDaPeca(cor: number): string {
  return svgDaCasa(1, 0, { cor, lados: 0, peca: true, ligado: false, simbolo: false });
}

/* ------------------------------------------------------------------ O tabuleiro e a miniatura */

/** O enquadramento do tabuleiro: as casas e a margem. */
export function quadroDe(n: number): string {
  const lado = n * 100 + 2 * MARGEM;
  return `${-MARGEM} ${-MARGEM} ${lado} ${lado}`;
}

/**
 * O piso inteiro: as casas, o rejunte (escondido até ficar pronto), um grupo por casa, o lugar das
 * marcas e o do brilho. Nesta ordem: o Tabuleiro acha cada parte pela posição.
 */
export function svgDoPiso(fase: Fase, caminhos: readonly Caminho[], vazias: readonly number[] = []): string {
  const { n } = fase;
  let casas = '';
  let rejuntes = '';
  let grupos = '';
  mapaDoPiso(fase, caminhos).forEach((casa, i) => {
    const x = xDa(n, i);
    const y = yDa(n, i);
    casas += `<rect class="cn-p-casa${vazias.includes(i) ? ' cn-p-casa--falta' : ''}" x="${x + 5}" y="${y + 5}" width="90" height="90" rx="11"/>`;
    rejuntes += `<rect class="cn-p-rejunte" x="${x - 1}" y="${y - 1}" width="102" height="102"/>`;
    grupos += `<g class="cn-p-c">${svgDaCasa(n, i, casa)}</g>`;
  });
  return `<g>${casas}</g><g>${rejuntes}</g><g>${grupos}</g><g></g><g></g>`;
}

/**
 * O piso pronto, para a miniatura: o mesmo desenho, com os cacos de cada tom num traço só. Um mês
 * inteiro na tela fica com poucas mil peças em vez de dezenas de milhares.
 */
export function svgDoPisoPronto(n: number, solucao: readonly Caminho[]): string {
  const cacos = new Map<string, string>();
  const pecas = new Map<string, string>();
  const contornos = new Map<number, string>();
  let simbolos = '';
  const juntar = <T>(mapa: Map<T, string>, chave: T, d: string) => mapa.set(chave, (mapa.get(chave) ?? '') + d);
  mapaDoPiso(faseDe(n, solucao), solucao).forEach((casa, i) => {
    if (!casa) return;
    const partes = partesDaCasa(n, i, casa);
    for (const c of partes.cacos) juntar(casa.peca ? pecas : cacos, c.tom, c.d);
    juntar(contornos, casa.cor, partes.contorno);
    simbolos += svgDoSimbolo(n, i, casa);
  });
  return (
    `<rect class="cn-p-rejunte" x="-1" y="-1" width="${n * 100 + 2}" height="${n * 100 + 2}"/>` +
    [...cacos].map(([tom, d]) => svgDoCaco(tom, d, false)).join('') +
    [...pecas].map(([tom, d]) => svgDoCaco(tom, d, true)).join('') +
    [...contornos].map(([cor, d]) => svgDoContorno(cor, d)).join('') +
    simbolos
  );
}

/* ------------------------------------------------------------------ As marcas por cima do piso */

export interface MarcasDaDica {
  olhar: readonly number[];
  trecho: readonly number[];
  apoio: readonly Par[];
  bloqueios: readonly Par[];
  cor: number;
  tipo: 'erro' | 'passo';
}

/** A moldura de uma casa: o destino do dedo ou a ponta selecionada. */
export function svgDoAlvo(n: number, i: number): string {
  return `<rect class="cn-p-alvo" x="${xDa(n, i) + 1}" y="${yDa(n, i) + 1}" width="98" height="98" rx="16"/>`;
}

/** A volta em torno de um grupo de casas, pelas divisas; vários grupos (ou um buraco) dão várias voltas. */
export function voltaDas(n: number, casas: readonly number[]): string {
  const dentro = new Set(casas);
  const canto = (x: number, y: number) => y * (n + 1) + x;
  // Os lados de fora, no sentido do relógio: de cada canto, para quais cantos eles vão.
  const saidas = new Map<number, number[]>();
  const lado = (de: number, para: number) => saidas.set(de, [...(saidas.get(de) ?? []), para]);
  for (const i of dentro) {
    const x = i % n;
    const y = Math.floor(i / n);
    if (!dentro.has(i - n)) lado(canto(x, y), canto(x + 1, y));
    if (x === n - 1 || !dentro.has(i + 1)) lado(canto(x + 1, y), canto(x + 1, y + 1));
    if (!dentro.has(i + n)) lado(canto(x + 1, y + 1), canto(x, y + 1));
    if (x === 0 || !dentro.has(i - 1)) lado(canto(x, y + 1), canto(x, y));
  }
  let d = '';
  for (const [inicio, primeiras] of saidas) {
    while (primeiras.length) {
      const volta = [inicio];
      for (let em = primeiras.pop()!; em !== inicio; em = saidas.get(em)!.pop()!) volta.push(em);
      d += `M${volta.map((c) => `${(c % (n + 1)) * 100} ${Math.floor(c / (n + 1)) * 100}`).join('L')}Z`;
    }
  }
  return d;
}

/** Cada marca é desenhada duas vezes: uma base clara (ou escura, no tema escuro) e o traço, para aparecer sobre qualquer caco. */
function marca(tipo: string, d: string): string {
  return d ? `<path class="cn-p-marca cn-p-marca--${tipo} cn-p-marca--base" d="${d}"/><path class="cn-p-marca cn-p-marca--${tipo}" d="${d}"/>` : '';
}

/** As marcas da dica: a moldura de onde olhar, os apoios, o trecho e os × das passagens que não dão certo. */
export function svgDaDica(n: number, dica: MarcasDaDica): string {
  const centro = (i: number): Ponto => [xDa(n, i) + 50, yDa(n, i) + 50];
  const semTraco = dica.tipo === 'erro' && dica.trecho.length > 1;
  const riscos = dica.bloqueios.map(([a, b]) => {
    const [ax, ay] = centro(a);
    const [bx, by] = centro(b);
    const x = (ax + bx) / 2;
    const y = (ay + by) / 2;
    return linha([[x - 15, y - 15], [x + 15, y + 15]]) + linha([[x + 15, y - 15], [x - 15, y + 15]]);
  });
  return (
    // O pedaço errado já tem o seu contorno: a moldura em volta dele só atrapalharia.
    (semTraco ? marca('erro', voltaDas(n, dica.trecho.slice(1))) : marca('olhar', voltaDas(n, dica.olhar))) +
    marca('apoio', dica.apoio.map(([a, b]) => linha([centro(a), centro(b)])).join('')) +
    (dica.tipo === 'passo' && dica.trecho.length > 1 ? marca('trecho', linha(dica.trecho.map(centro))) : '') +
    marca('bloqueio', riscos.join(''))
  );
}

/* ------------------------------------------------------------------ A festa */

/** Quando o rejunte chega à casa, saindo da última casa riscada (ms). */
export function atrasoDoRejunte(n: number, i: number, ultima: number): number {
  return (Math.abs((i % n) - (ultima % n)) + Math.abs(Math.floor(i / n) - Math.floor(ultima / n))) * 42;
}

/** Quando a onda de brilho passa pela casa, na diagonal (ms). */
export function atrasoDoBrilho(n: number, i: number): number {
  return Math.round(520 + (((i % n) + Math.floor(i / n)) * 560) / (2 * n - 2));
}

export function svgDoBrilho(n: number): string {
  let brilhos = '';
  for (let i = 0; i < n * n; i++) {
    brilhos += `<rect class="cn-p-brilho" x="${xDa(n, i)}" y="${yDa(n, i)}" width="100" height="100" style="--espera:${atrasoDoBrilho(n, i)}ms"/>`;
  }
  return brilhos;
}

/* ------------------------------------------------------------------ Da tela para as casas */

/** Um ponto da tela em casas (0 a n), dado o quadrado que o tabuleiro ocupa nela. */
export function pontoNoPiso(n: number, quadro: { left: number; top: number; width: number }, x: number, y: number): [number, number] {
  const lado = quadro.width / (n * 100 + 2 * MARGEM);
  return [((x - quadro.left) / lado - MARGEM) / 100, ((y - quadro.top) / lado - MARGEM) / 100];
}

/** A casa do ponto; na margem, a mais perto. */
export function casaDoPonto(n: number, x: number, y: number): number {
  const dentro = (v: number) => Math.min(n - 1, Math.max(0, Math.floor(v)));
  return dentro(y) * n + dentro(x);
}

/** Para onde a tecla leva o foco. null: a tecla não anda no tabuleiro. Na borda, fica onde está. */
export function casaPelaTecla(n: number, i: number, tecla: string): number | null {
  const x = i % n;
  switch (tecla) {
    case 'ArrowUp':
      return i >= n ? i - n : i;
    case 'ArrowDown':
      return i < n * n - n ? i + n : i;
    case 'ArrowLeft':
      return x > 0 ? i - 1 : i;
    case 'ArrowRight':
      return x < n - 1 ? i + 1 : i;
    case 'Home':
      return i - x;
    case 'End':
      return i - x + n - 1;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ Em palavras */

export const lugarDaCasa = (n: number, i: number) => `linha ${Math.floor(i / n) + 1}, coluna ${(i % n) + 1}`;

/** O que o leitor de tela diz da casa: "linha 1, coluna 2: Telha (bola), peça". */
export function textoDaCasa(n: number, i: number, casa: CasaDoPiso | null): string {
  if (!casa) return `${lugarDaCasa(n, i)}: vazia`;
  return `${lugarDaCasa(n, i)}: ${nomeDaCor(casa.cor)}, ${casa.peca ? 'peça' : 'caminho'}${casa.ligado ? ', par ligado' : ''}`;
}
