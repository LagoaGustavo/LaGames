/**
 * O gesto do dedo, sem tela: recebe por onde o dedo passou e devolve os caminhos. As regras estão no
 * estudo (docs/jogos/ligar-pontos-estudo.md, seção 6) e no design (connect-design.md, seção 5).
 *
 * `caminhos` tem uma lista de casas por cor, sempre começando numa das duas peças; [] = nada riscado.
 * O gesto guarda os caminhos de antes (`base`) e só o seu próprio traço: o que se vê é sempre calculado
 * a partir da base. Por isso recuar devolve sozinho tudo o que o gesto tinha cortado.
 */
import { saoVizinhas, vizinhasDe, type Caminho, type Fase } from './motor/geometria';

/** Quanto o dedo precisa passar da divisa para trocar de casa (fração da casa). */
const FOLGA = 0.12;
/** O maior trecho que a ponta anda sozinha para alcançar o dedo, em casas. */
const ALCANCE_DO_ATALHO = 3;

export interface Gesto {
  readonly fase: Fase;
  readonly pecas: ReadonlyMap<number, number>;
  readonly base: readonly Caminho[];
  readonly bloquear: boolean;
  readonly cor: number;
  /** O pedaço que já existia onde o dedo encostou. */
  readonly inicio: Caminho;
  /** O caminho da cor agora. */
  readonly traco: number[];
  /** O dedo, em casas (0 a n), e a casa em que ele está. */
  x: number;
  y: number;
  casa: number;
}

const ultimaDe = (c: Caminho) => c[c.length - 1];
const iguais = (a: Caminho, b: Caminho) => a.length === b.length && a.every((casa, j) => casa === b[j]);

/** De que cor é a peça de cada casa. */
export function pecasDe(fase: Fase): ReadonlyMap<number, number> {
  const pecas = new Map<number, number>();
  fase.pares.forEach(([a, b], cor) => {
    pecas.set(a, cor);
    pecas.set(b, cor);
  });
  return pecas;
}

/** O caminho vai de uma peça da cor até a outra. */
export function ligado(fase: Fase, cor: number, c: Caminho): boolean {
  if (c.length < 2) return false;
  const [a, b] = fase.pares[cor];
  const de = c[0];
  const ate = ultimaDe(c);
  return (de === a && ate === b) || (de === b && ate === a);
}

/** Os dois tabuleiros têm os mesmos caminhos. */
export function mesmosCaminhos(a: readonly Caminho[], b: readonly Caminho[]): boolean {
  return a === b || (a.length === b.length && a.every((c, cor) => iguais(c, b[cor])));
}

/** A cor que ocupa cada casa, contando as peças; -1 = vazia. */
function donosDe(fase: Fase, caminhos: readonly Caminho[]): Int8Array {
  const donos = new Int8Array(fase.n * fase.n).fill(-1);
  fase.pares.forEach((par, cor) => par.forEach((casa) => (donos[casa] = cor)));
  caminhos.forEach((c, cor) => c.forEach((casa) => (donos[casa] = cor)));
  return donos;
}

export interface Situacao {
  cheias: number;
  vazias: number[];
  ligados: number;
  pronto: boolean;
  /** Tudo ligado, mas ainda há casas vazias. */
  sobrou: boolean;
}

export function situacao(fase: Fase, caminhos: readonly Caminho[]): Situacao {
  const vazias: number[] = [];
  donosDe(fase, caminhos).forEach((cor, casa) => {
    if (cor < 0) vazias.push(casa);
  });
  const ligados = caminhos.filter((c, cor) => ligado(fase, cor, c)).length;
  const tudoLigado = ligados === fase.pares.length;
  return {
    cheias: fase.n * fase.n - vazias.length,
    vazias,
    ligados,
    pronto: tudoLigado && vazias.length === 0,
    sobrou: tudoLigado && vazias.length > 0,
  };
}

export interface OpcoesDoGesto {
  /** Passar sobre outra cor não corta: ela vira parede. */
  bloquear?: boolean;
  /** Onde o dedo encostou, em casas. Sem isto, o meio da casa. */
  ponto?: readonly [x: number, y: number];
}

/** O dedo encostou na casa. null: ali não há peça nem caminho. */
export function comecar(fase: Fase, caminhos: readonly Caminho[], casa: number, opcoes: OpcoesDoGesto = {}): Gesto | null {
  const pecas = pecasDe(fase);
  let cor = pecas.get(casa);
  let inicio: number[];
  if (cor !== undefined) {
    inicio = [casa];
  } else {
    cor = caminhos.findIndex((c) => c.includes(casa));
    if (cor < 0) return null;
    inicio = caminhos[cor].slice(0, caminhos[cor].indexOf(casa) + 1);
  }
  const [x, y] = opcoes.ponto ?? [(casa % fase.n) + 0.5, Math.floor(casa / fase.n) + 0.5];
  return { fase, pecas, base: caminhos, bloquear: opcoes.bloquear ?? false, cor, inicio, traco: [...inicio], x, y, casa };
}

/** O que sobra de um caminho por onde o traço passou: começa na peça e tem pelo menos duas casas. */
function sobraDoCorte(g: Gesto, cor: number, noTraco: ReadonlySet<number>): Caminho {
  const c = g.base[cor];
  const comeco = c.slice(0, c.findIndex((casa) => noTraco.has(casa)));
  let sobra: Caminho = comeco;
  if (ligado(g.fase, cor, c)) {
    // Preso às duas peças: fica o pedaço mais comprido.
    const aoContrario = [...c].reverse();
    const fim = aoContrario.slice(0, aoContrario.findIndex((casa) => noTraco.has(casa)));
    if (fim.length > comeco.length) sobra = fim;
  }
  return sobra.length > 1 ? sobra : [];
}

/** Os caminhos como estão agora. Sem mudança, é a própria base (o mesmo objeto). */
export function atual(g: Gesto): readonly Caminho[] {
  if (iguais(g.traco, g.inicio)) return g.base;
  const noTraco = new Set(g.traco);
  return g.base.map((c, cor) => {
    if (cor === g.cor) return g.traco.length > 1 ? [...g.traco] : [];
    return c.some((casa) => noTraco.has(casa)) ? sobraDoCorte(g, cor, noTraco) : c;
  });
}

/** O gesto cortou alguma outra cor. */
export function cortando(g: Gesto): boolean {
  return g.base.some((c, cor) => cor !== g.cor && c.some((casa) => g.traco.includes(casa)));
}

function parede(g: Gesto, casa: number): boolean {
  const peca = g.pecas.get(casa);
  if (peca !== undefined) return peca !== g.cor;
  return g.bloquear && g.base.some((c, cor) => cor !== g.cor && c.includes(casa));
}

/** Leva a ponta a uma casa: recua, se já passou por ela, ou avança. false: não dá. */
function passo(g: Gesto, casa: number): boolean {
  const j = g.traco.indexOf(casa);
  if (j >= 0) {
    g.traco.length = j + 1;
    return true;
  }
  if (ligado(g.fase, g.cor, g.traco) || parede(g, casa) || !saoVizinhas(g.fase.n, ultimaDe(g.traco), casa)) return false;
  g.traco.push(casa);
  return true;
}

/** O caminho mais curto da ponta até o alvo só por casas vazias, para o dedo que contornou uma parede. */
function atalho(g: Gesto, alvo: number, donos: Int8Array): number[] | null {
  const vizinhas = vizinhasDe(g.fase.n);
  const vistas = new Set(g.traco);
  let borda: number[][] = [[]];
  for (let volta = 0; volta < ALCANCE_DO_ATALHO; volta++) {
    const proxima: number[][] = [];
    for (const trecho of borda) {
      for (const casa of vizinhas[trecho.length ? ultimaDe(trecho) : ultimaDe(g.traco)]) {
        if (casa === alvo) return [...trecho, casa];
        if (donos[casa] >= 0 || vistas.has(casa)) continue;
        vistas.add(casa);
        proxima.push([...trecho, casa]);
      }
    }
    borda = proxima;
  }
  return null;
}

/**
 * As casas que a reta do dedo atravessa depois da primeira, sempre em ângulo reto. As duas pontas,
 * em casas, têm de estar dentro do tabuleiro.
 */
export function atravessa(n: number, x0: number, y0: number, x1: number, y1: number): number[] {
  const casas: number[] = [];
  let cx = Math.floor(x0);
  let cy = Math.floor(y0);
  const fx = Math.floor(x1);
  const fy = Math.floor(y1);
  const dx = x1 - x0;
  const dy = y1 - y0;
  // Em que ponto da reta (0 a 1) ela cruza a próxima divisa de cada lado.
  let tx = dx ? ((dx > 0 ? cx + 1 : cx) - x0) / dx : Infinity;
  let ty = dy ? ((dy > 0 ? cy + 1 : cy) - y0) / dy : Infinity;
  while (cx !== fx || cy !== fy) {
    if (cy === fy || (cx !== fx && tx <= ty)) {
      cx += Math.sign(dx);
      tx += Math.abs(1 / dx);
    } else {
      cy += Math.sign(dy);
      ty += Math.abs(1 / dy);
    }
    casas.push(cy * n + cx);
  }
  return casas;
}

const entre = (v: number, menor: number, maior: number) => Math.min(maior, Math.max(menor, v));

/** Leva o dedo até (x, y), em casas. Devolve true se o caminho mudou. */
export function mover(g: Gesto, x: number, y: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const { n } = g.fase;
  const px = entre(x, 0, n - 0.001);
  const py = entre(y, 0, n - 0.001);
  const cx = g.casa % n;
  const cy = Math.floor(g.casa / n);
  if (px > cx - FOLGA && px < cx + 1 + FOLGA && py > cy - FOLGA && py < cy + 1 + FOLGA) return false;

  // A reta sai sempre de dentro da casa atual, para não pular a divisa que o dedo já tinha passado.
  const passagem = atravessa(n, entre(g.x, cx + 0.001, cx + 0.999), entre(g.y, cy + 0.001, cy + 0.999), px, py);
  g.x = px;
  g.y = py;

  const antes = [...g.traco];
  const donos = donosDe(g.fase, g.base);
  const deOutra = (casa: number) => donos[casa] >= 0 && donos[casa] !== g.cor;
  let de = g.casa;
  passagem.forEach((daReta, j) => {
    let casa = daReta;
    const seguinte = passagem[j + 1];
    if (seguinte !== undefined && naDiagonal(n, de, seguinte)) {
      // Na esquina há dois lados possíveis: prefere o que não corta ninguém.
      const outroLado = de + seguinte - casa;
      if (deOutra(casa) && !deOutra(outroLado)) casa = outroLado;
    }
    const entrou = passo(g, casa);
    if (!entrou && seguinte === undefined && !ligado(g.fase, g.cor, g.traco) && !parede(g, casa)) {
      atalho(g, casa, donos)?.forEach((c) => g.traco.push(c));
    }
    de = casa;
  });
  g.casa = ultimaDe(passagem);
  return !iguais(antes, g.traco);
}

function naDiagonal(n: number, a: number, b: number): boolean {
  return Math.abs((a % n) - (b % n)) === 1 && Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
}

export type Efeito = 'casa' | 'recuou' | 'ligou' | 'cortou';

/** O que o último movimento fez, para o som: `antes` são os caminhos e `passos`, o tamanho do traço, antes dele. */
export function efeitoDe(g: Gesto, antes: readonly Caminho[], passos: number): Efeito {
  const cortou = atual(g).some((c, cor) => cor !== g.cor && c.length < antes[cor].length);
  if (cortou) return 'cortou';
  if (ligado(g.fase, g.cor, g.traco)) return 'ligou';
  return g.traco.length > passos ? 'casa' : 'recuou';
}

/** O dedo saiu perto de onde encostou (até meia casa além dela): foi um toque, não um arraste. */
export function foiToque(n: number, casa: number, x: number, y: number): boolean {
  return Math.abs(x - (casa % n) - 0.5) < 1 && Math.abs(y - Math.floor(casa / n) - 0.5) < 1;
}

/** O celular interrompeu o gesto: o traço recua até não cortar ninguém. */
export function interromper(g: Gesto): readonly Caminho[] {
  while (cortando(g)) g.traco.pop();
  return atual(g);
}

/** De onde a cor cresce quando se joga só com toques: a ponta do caminho ou, sem caminho, a peça tocada. */
export function pontaDe(caminhos: readonly Caminho[], cor: number, peca: number): number {
  const c = caminhos[cor];
  return c.length ? ultimaDe(c) : peca;
}

/**
 * Jogar só com toques: leva a cor, da ponta `de` até a casa, em linha reta livre. null: não dá.
 * Só acrescenta: se fosse preciso apagar alguma coisa, também não dá.
 */
export function tocar(fase: Fase, caminhos: readonly Caminho[], cor: number, de: number, casa: number): readonly Caminho[] | null {
  const { n } = fase;
  const c = caminhos[cor];
  if (de === casa || ligado(fase, cor, c)) return null;
  if (c.length ? ultimaDe(c) !== de : !fase.pares[cor].includes(de)) return null;
  const dx = (casa % n) - (de % n);
  const dy = Math.floor(casa / n) - Math.floor(de / n);
  if (dx && dy) return null;

  const salto = dx ? Math.sign(dx) : n * Math.sign(dy);
  const donos = donosDe(fase, caminhos);
  const novo = c.length ? [...c] : [de];
  for (let i = de + salto; i !== casa; i += salto) {
    if (donos[i] >= 0) return null;
    novo.push(i);
  }
  const chegaNoPar = fase.pares[cor].includes(casa) && casa !== novo[0];
  if (donos[casa] >= 0 && !chegaNoPar) return null;
  novo.push(casa);
  return caminhos.map((outro, k) => (k === cor ? novo : outro));
}
