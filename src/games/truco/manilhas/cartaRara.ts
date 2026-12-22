/**
 * Carta rara, a parte pura (a opção da Config; decisão do dono de 21/12/2026: "carta rara como
 * opção", sem fogo no zap). A sensação de tirar uma carta rara: na abertura, a manilha SALTA para
 * fora do leque, dá um lampejo e assenta com uma moldura de metal que sobe de raridade:
 *   pica-fumo ♦  bronze    um fio e 1 brilho                                                  0,6 s
 *   espadilha ♠  prata     dois fios, tachas e 2 brilhos; as vizinhas abrem espaço              0,85 s
 *   copas ♥      ouro      aro, cantoneiras e 3 brilhos; a mesa escurece, raios atrás            1,1 s
 *   zap ♣        lendária  ouro vivo, diamantes, fio e reflexo de prisma, 4 brilhos; treme,       1,4 s
 *                          paira, bate na mesa (a mesa treme, corre uma onda, a coroa de raios
 *                          estoura). Sem fogo e sem brasa.
 * Daqui saem os níveis, os quadros do salto, as horas de cada pedaço do PA, as faíscas, o reflexo
 * que segue o dedo e a geometria dos desenhos. O desenho e o movimento ficam em
 * `componentes/manilhas/` (CartaRara.tsx, paDaCartaRara.ts, carta-rara.css). A duração, a
 * vibração e as partículas de cada rajada vêm de roteiro.ts (`receitaDoPA`, `planoDoPA`), pelo
 * passo do plano. Daqui para roteiro.ts, só tipos: o pedaço da Carta rara, baixado à parte, não
 * puxa nada do pedaço do Truco.
 */
import type { ForcaDaManilha, TipoDePA } from './roteiro';

/** Um quadro do salto: [fração do tempo, x, y (px numa carta de 104), escala, giro em graus]. */
export type QuadroDoSalto = readonly [number, number, number, number, number];
/** `brilhante`: estrela de pontas finas com o miolo branco (só o zap). */
export type FormaDaFaisca = 'ponto' | 'estrela' | 'brilhante';

export interface NivelRaro {
  metal: 'bronze' | 'prata' | 'ouro' | 'lendária';
  /** Frações do PA completo: o alto do salto e o pouso (no zap, a batida na mesa). */
  pico: number;
  pouso: number;
  salto: readonly QuadroDoSalto[];
  saltoCurto: readonly QuadroDoSalto[];
  /** Quanto as vizinhas abrem espaço (px numa carta de 104). */
  empurra: number;
  /** As faíscas: cores sorteadas e formas em rodízio. */
  cores: readonly string[];
  formas: readonly FormaDaFaisca[];
}

export const NIVEIS: Readonly<Record<ForcaDaManilha, NivelRaro>> = {
  1: {
    metal: 'bronze',
    pico: 0.38,
    pouso: 0.62,
    salto: [[0, 0, 0, 1, 0], [0.12, 0, 3, 0.96, 0], [0.38, 0, -26, 1.12, -3], [0.62, 0, -5, 1.02, 1], [0.8, 0, 1, 0.995, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -10, 1.04, -1], [0.7, 0, 1, 0.99, 0], [1, 0, 0, 1, 0]],
    empurra: 0,
    // O bronze é o único metal perto do laranja: só na mão, onde não há anel de dupla (2.5, regra 2).
    cores: ['#F6D9B5', '#E2B07E', '#C98E5A'],
    formas: ['ponto', 'ponto', 'estrela'],
  },
  2: {
    metal: 'prata',
    pico: 0.35,
    pouso: 0.8,
    salto: [[0, 0, 0, 1, 0], [0.1, 0, 3, 0.95, 0], [0.35, 0, -44, 1.2, 5], [0.5, 0, -38, 1.19, -2], [0.62, 0, -40, 1.19, 1], [0.8, 0, 3, 0.98, 0], [0.9, 0, -3, 1.01, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -16, 1.06, 2], [0.7, 0, 2, 0.99, 0], [1, 0, 0, 1, 0]],
    empurra: 8,
    cores: ['#FFFFFF', '#E3E9ED', '#C3CDD4'],
    formas: ['estrela', 'estrela', 'ponto'],
  },
  3: {
    metal: 'ouro',
    pico: 0.3,
    pouso: 0.8,
    salto: [[0, 0, 0, 1, 0], [0.08, 0, 4, 0.95, 0], [0.3, 0, -62, 1.3, -7], [0.42, 0, -56, 1.29, 4], [0.52, 0, -59, 1.3, -2], [0.62, 0, -55, 1.29, 1], [0.8, 0, 5, 0.97, 0], [0.9, 0, -4, 1.02, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -22, 1.09, -3], [0.7, 0, 2, 0.985, 0], [1, 0, 0, 1, 0]],
    empurra: 15,
    cores: ['#FFF6D8', '#FFE07A', '#F2BF2E', '#FFFFFF'],
    formas: ['estrela', 'ponto', 'estrela'],
  },
  4: {
    metal: 'lendária',
    pico: 0.28,
    pouso: 0.58,
    salto: [
      [0, 0, 0, 1, 0],
      [0.03, -2, 2, 0.97, -1.5],
      [0.06, 2, 3, 0.96, 1.5],
      [0.09, -2, 3, 0.96, -1.5],
      [0.12, 2, 4, 0.95, 1.5],
      [0.15, 0, 4, 0.95, 0],
      [0.28, 0, -86, 1.42, 8],
      [0.36, 0, -80, 1.4, -4],
      [0.44, 1, -84, 1.41, 3],
      [0.5, 0, -80, 1.4, -1],
      [0.58, 0, 8, 0.96, 0],
      [0.66, 0, -10, 1.05, 0],
      [0.76, 0, 3, 0.99, 0],
      [0.86, 0, -2, 1.01, 0],
      [1, 0, 0, 1, 0],
    ],
    saltoCurto: [[0, 0, 0, 1, 0], [0.08, -1.5, 1, 0.98, -1], [0.14, 1.5, 1, 0.98, 1], [0.35, 0, -30, 1.12, 4], [0.7, 0, 3, 0.98, 0], [1, 0, 0, 1, 0]],
    empurra: 22,
    // Só ouro, creme e branco: fora do contorno da carta não vai matiz de prisma (nem vermelho de fogo).
    cores: ['#FFFFFF', '#FFF6D8', '#FFE59A', '#F2BF2E'],
    formas: ['brilhante', 'brilhante', 'estrela'],
  },
};

/** Um quadro das Web Animations (offset, easing e transform), sem depender do DOM. */
export type QuadroDeTransform = {
  offset: number;
  easing: string;
  transform: string;
};

const SOBE = 'cubic-bezier(.2,.9,.3,1)'; // sai rápido e freia
const DESCE = 'cubic-bezier(.55,0,.85,.45)'; // acelera (gravidade)

/**
 * Os quadros do salto da carta, já na escala `k` (largura / 104). Subindo, sai rápido e freia;
 * descendo, acelera (gravidade); de lado (o tremor do zap), suave.
 */
export function quadrosDoSalto(forca: ForcaDaManilha, pa: TipoDePA, k: number): QuadroDeTransform[] {
  const lista = pa === 'curto' ? NIVEIS[forca].saltoCurto : NIVEIS[forca].salto;
  return lista.map(([offset, x, y, s, r], i) => {
    const prox = lista[i + 1];
    const easing = !prox ? 'linear' : prox[2] < y - 0.5 ? SOBE : prox[2] > y + 0.5 ? DESCE : 'ease-in-out';
    return { offset, easing, transform: `translate(${(x * k).toFixed(1)}px, ${(y * k).toFixed(1)}px) scale(${s}) rotate(${r}deg)` };
  });
}

/**
 * As vizinhas abrem espaço (só no PA completo e só a manilha mais forte empurra): vão para o lado
 * `lado` (−1 esquerda, 1 direita), voltam e quicam um pouco para dentro no pouso.
 */
export function quadrosDoEmpurrao(forca: ForcaDaManilha, lado: -1 | 1, k: number): QuadroDeTransform[] {
  const n = NIVEIS[forca];
  const volta = Math.max(n.pico + 0.05, n.pouso - 0.12);
  return [
    { offset: 0, easing: SOBE, transform: 'none' },
    { offset: n.pico, easing: 'ease-in-out', transform: `translateX(${(lado * n.empurra * k).toFixed(1)}px) rotate(${lado * 3}deg)` },
    { offset: volta, easing: 'cubic-bezier(.5,0,.7,1)', transform: `translateX(${(lado * n.empurra * k * 0.8).toFixed(1)}px) rotate(${lado * 2}deg)` },
    { offset: Math.min(0.97, n.pouso + 0.06), easing: 'ease-out', transform: `translateX(${(-lado * 2 * k).toFixed(1)}px)` },
    { offset: 1, easing: 'linear', transform: 'none' },
  ];
}

/** Um pedaço do PA: quando começa (ms depois do começo do PA desta manilha) e quanto dura. */
export interface Trecho {
  atraso: number;
  duracao: number;
}

/** As horas de cada pedaço do PA de uma manilha (o desenho de cada pedaço fica em paDaCartaRara.ts). */
export interface RoteiroRaro {
  /** Duração do PA (a do passo do plano, de roteiro.ts). */
  duracao: number;
  /** O alto do salto e o pouso (no zap completo, a batida na mesa). */
  alto: number;
  pouso: number;
  /** Quando a carta volta à altura dela no leque (a vizinha da direita torna a cobrir o canto). */
  baixa: number;
  /** As vizinhas abrem espaço (só no completo, da espadilha para cima). */
  empurrao: boolean;
  /**
   * A mesa escurece um instante (só no completo do copas e do zap): até `alvo` de opacidade, que
   * segura entre as frações `escuro` do trecho.
   */
  veu: (Trecho & { alvo: number; escuro: readonly [number, number] }) | null;
  /** O clarão atrás da carta: acende até `brilho` e cresce até `escala`. */
  clarao: Trecho & { brilho: number; escala: number };
  /** Os anéis que correm para fora (1; 2 no completo do copas e do zap), até `escala`. */
  aneis: (Trecho & { escala: number })[];
  /** Os raios de rótulo antigo atrás da carta (copas e zap), girando até `giro` graus. */
  raios: (Trecho & { giro: number }) | null;
  /** A moldura de raridade "carimba" na carta, vindo de `de` vezes o tamanho. */
  moldura: Trecho & { de: number };
  /** Os brilhos da coluna de força acendem um por um (1 a 4). */
  estrelas: Trecho[];
  /** O reflexo que cruza a carta: no zap, o prisma; nas outras, o relâmpago branco. */
  reflexo: Trecho & { tipo: 'prisma' | 'relampago' };
  /** Zap completo: na batida a mesa treme e corre uma onda. */
  batida: { tremor: Trecho; onda: Trecho } | null;
  /** A aura atrás da mão acende (no zap completo, a coroa de raios estoura na batida). */
  aura: Trecho & { estoura: boolean };
  /** Quando soltam as faíscas do alto e as da batida (a quantidade vem do plano). */
  faiscas: { alto: number; batida: number };
}

/** As horas do PA de uma manilha; `duracao`: a do passo do plano (`receitaDoPA('carta-rara', forca, pa)`). */
export function roteiroDaCartaRara(forca: ForcaDaManilha, pa: TipoDePA, duracao: number): RoteiroRaro {
  const n = NIVEIS[forca];
  const curto = pa === 'curto';
  const D = duracao;
  const tp = Math.round(D * (curto ? 0.35 : n.pico));
  const ts = Math.round(D * (curto ? 0.7 : n.pouso));
  const zapCompleto = forca === 4 && !curto;
  return {
    duracao: D,
    alto: tp,
    pouso: ts,
    baixa: Math.max(ts, D * 0.82),
    empurrao: !curto && n.empurra > 0,
    veu: !curto && forca >= 3 ? { atraso: 0, duracao: D + 200, alvo: forca === 4 ? 0.55 : 0.3, escuro: [n.pico, n.pouso] } : null,
    clarao: { atraso: tp - 60, duracao: curto ? 280 : 320 + 70 * forca, brilho: forca === 1 ? 0.75 : 1, escala: 1.2 + 0.12 * forca },
    aneis: Array.from({ length: !curto && forca >= 3 ? 2 : 1 }, (_, i) => ({
      atraso: tp - 40 + i * 120,
      duracao: (curto ? 380 : 460) + 60 * forca,
      escala: 1.8 + 0.25 * forca,
    })),
    raios: forca >= 3 ? { atraso: tp - 80, duracao: curto ? 420 : 560 + 120 * (forca - 2), giro: forca === 4 ? 45 : 25 } : null,
    moldura: { atraso: tp - 40, duracao: curto ? 200 : 300, de: curto ? 1.06 : 1.18 },
    estrelas: Array.from({ length: forca }, (_, i) => ({
      atraso: (curto ? tp : tp + 70) + i * (curto ? 45 : forca === 4 ? 115 : 95),
      duracao: curto ? 180 : 280,
    })),
    // No curto, o relâmpago termina antes do PA: se ainda corresse quando o laço do CSS começa, o
    // Chrome deixava o laço fora do compositor (a pica-fumo, com 300 ms, passava do ponto).
    reflexo:
      forca === 4
        ? { tipo: 'prisma', atraso: curto ? tp - 40 : tp - 60, duracao: curto ? 420 : 640 }
        : { tipo: 'relampago', atraso: tp, duracao: curto ? Math.min(260, D - tp) : 300 + 40 * forca },
    batida: zapCompleto ? { tremor: { atraso: ts, duracao: 320 }, onda: { atraso: ts - 10, duracao: 700 } } : null,
    aura: {
      atraso: curto ? tp : forca === 4 ? ts - 40 : forca === 3 ? tp + 180 : tp + 60,
      duracao: zapCompleto ? 720 : curto ? 260 : 520,
      estoura: zapCompleto,
    },
    faiscas: { alto: tp - 30, batida: ts },
  };
}

/**
 * A aura fica atrás da mão inteira (no FundoDoPA), fora da vaga da carta: o PA a põe no centro da
 * carta e torna a pôr quando a mão termina de abrir (`abrir` ms: as cartas sobem e crescem em 120
 * ms) e quando o dedo para de andar (`dedo` ms depois do último movimento: a carta na mira sobe).
 */
export const ACOMPANHAR_A_AURA = { abrir: 150, dedo: 200 } as const;

/** Movimento reduzido: nada salta nem voa; a moldura, os brilhos e a aura só esmaecem (5.5). */
export const ESMAECER = {
  moldura: { atraso: 0, duracao: 220 },
  /** O 1º brilho; os seguintes, `passo` ms depois um do outro. */
  estrela: { atraso: 140, duracao: 150, passo: 120 },
  aura: { atraso: 0, duracao: 320 },
  /** Quando os laços calmos assumiriam (no reduzido, ficam parados pelo CSS). */
  viva: 500,
} as const;

/** Uma faísca do PA, sorteada: de onde sai é de quem desenha; isto é o caminho. */
export interface Faisca {
  forma: FormaDaFaisca;
  cor: string;
  /** Lado do quadrado, em px. */
  tamanho: number;
  /** Para onde vai (px) e quanto cai (ou sobe, se negativo) no fim. */
  dx: number;
  dy: number;
  queda: number;
  /** Giro final, em graus. */
  giro: number;
  duracao: number;
  atraso: number;
}

/**
 * A `i`-ésima faísca de uma rajada. `onde`: no alto do salto (sobem em leque) ou na batida do zap
 * (espirram rente à mesa, para os dois lados). `k`: largura da carta / 104. `sorte`: o sorteio
 * (Math.random no jogo; fixo nos testes).
 */
export function faisca(forca: ForcaDaManilha, onde: 'alto' | 'batida', i: number, k: number, sorte: () => number): Faisca {
  const n = NIVEIS[forca];
  const forma = n.formas[i % n.formas.length]!;
  const cor = n.cores[Math.floor(sorte() * n.cores.length)]!;
  const tamanho = (forma === 'brilhante' ? 11 + sorte() * 8 : 6 + sorte() * 8) * (0.85 + 0.08 * forca) * Math.max(0.75, k);
  let ang: number;
  let dist: number;
  let queda: number;
  if (onde === 'alto') {
    ang = -90 + (sorte() * 2 - 1) * (forca >= 3 ? 115 : 85);
    dist = (34 + 14 * forca + sorte() * (30 + 20 * forca)) * k;
    queda = 14 + sorte() * 26;
  } else {
    ang = sorte() < 0.5 ? 180 + sorte() * 30 : -sorte() * 30;
    dist = (60 + sorte() * 70) * k;
    queda = -(12 + sorte() * 34);
  }
  const rad = (ang * Math.PI) / 180;
  const giro = (sorte() * 2 - 1) * 300;
  return {
    forma,
    cor,
    tamanho,
    dx: Math.cos(rad) * dist,
    dy: Math.sin(rad) * dist,
    queda,
    giro,
    duracao: 620 + sorte() * 380 + forca * 50,
    atraso: sorte() * 70,
  };
}

/**
 * O reflexo e a leve inclinação seguem o dedo: `x`, `y` do dedo e o centro da carta na tela (px da
 * página); `largura` da carta. Longe da carta, para no máximo (12° para os lados, 8° para cima e
 * para baixo; o reflexo anda de −90% a 70%).
 */
export function reflexoDoDedo(x: number, y: number, centroX: number, centroY: number, largura: number): { inclina: string; reflexo: string } {
  const limitar = (v: number) => Math.max(-1, Math.min(1, v));
  const dx = limitar((x - centroX) / (largura * 1.3));
  const dy = limitar((y - centroY) / (largura * 1.6));
  return {
    inclina: `rotateY(${(dx * 12).toFixed(2)}deg) rotateX(${(-dy * 8).toFixed(2)}deg)`,
    reflexo: `translateX(${(dx * 80 - 10).toFixed(1)}%) rotate(18deg)`,
  };
}

/* ================================================================== Desenhos (caixa da carta: 100 × 140) */

/** Brilho de 4 pontas (a coluna de força, as cintilas e as faíscas). Caixa −11..11. */
export const ESTRELA = 'M0 -11C1.4 -3.6 3.6 -1.4 11 0C3.6 1.4 1.4 3.6 0 11C-1.4 3.6 -3.6 1.4 -11 0C-3.6 -1.4 -1.4 -3.6 0 -11Z';

/** Retângulo da carta recuado `i` (negativo: por fora), em atributos de `<rect>`. */
export const caixa = (i: number) => ({ x: i, y: i, width: 100 - 2 * i, height: 140 - 2 * i, rx: Math.max(8 - i, 1.5) });

/** Fio interno que para acima da faixa do apelido (y 118): a faixa vira a placa da moldura. */
export function fioInterno(i: number, ate = 116): string {
  const r = Math.max(8 - i, 2.5);
  return `M${i} ${ate}V${i + r}Q${i} ${i} ${i + r} ${i}H${100 - i - r}Q${100 - i} ${i} ${100 - i} ${i + r}V${ate}`;
}

export const losango = (x: number, y: number, r: number) => `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`;

/** Cantoneira de metal abraçando a quina por fora (o: borda de fora, i: de dentro, L: braço). */
export function cantoneira(L: number, o: number, i: number): string {
  return `M${o} ${L}V${o + 5}Q${o} ${o} ${o + 5} ${o}H${L}V${i}H${i + 4}Q${i} ${i} ${i} ${i + 4}V${L}Z`;
}

/** As 4 quinas: a de cima à esquerda e as espelhadas. */
export const QUINAS = ['', 'translate(100 0) scale(-1 1)', 'translate(0 140) scale(1 -1)', 'translate(100 140) scale(-1 -1)'] as const;

/** As tachas da prata: nos cantos e no meio das laterais. */
export const TACHAS: readonly (readonly [number, number])[] = [[2.6, 2.6], [97.4, 2.6], [2.6, 137.4], [97.4, 137.4], [2.6, 70], [97.4, 70]];

/** As medidas da moldura de cada metal (ver `Moldura` em CartaRara.tsx). */
export interface MedidasDaMoldura {
  /** Largura do fio de metal principal (na caixa recuada 2,1). */
  fio: number;
  /** Fio interno (prata para cima): recuo e largura. */
  interno: { recuo: number; largura: number } | null;
  /** Aro por fora (ouro e lendária): recuo (negativo), largura e o contorno de tinta. */
  aro: { recuo: number; largura: number; tinta: number; tintaLargura: number } | null;
  /** Cantoneiras (ouro e lendária): braço, borda de fora e de dentro. */
  cantos: { braco: number; fora: number; dentro: number } | null;
}

export const MOLDURA: Readonly<Record<ForcaDaManilha, MedidasDaMoldura>> = {
  1: { fio: 3.2, interno: null, aro: null, cantos: null },
  2: { fio: 3.4, interno: { recuo: 5.1, largura: 0.9 }, aro: null, cantos: null },
  3: { fio: 3.6, interno: { recuo: 5.3, largura: 1.1 }, aro: { recuo: -1.6, largura: 2, tinta: -3.1, tintaLargura: 0.9 }, cantos: { braco: 15, fora: -3.2, dentro: 1.5 } },
  4: { fio: 3.9, interno: { recuo: 5.25, largura: 1.4 }, aro: { recuo: -2.3, largura: 2.6, tinta: -4.2, tintaLargura: 1 }, cantos: { braco: 22, fora: -4.4, dentro: 1.7 } },
};

/** A tinta fina que contorna o metal por dentro. */
export const TINTA_DA_BORDA: Readonly<Record<ForcaDaManilha, string>> = { 1: '#4A2C14', 2: '#3C464D', 3: '#5C3D05', 4: '#3B2C00' };

/** Os diamantes da moldura do zap, na borda (centro x 50): [y, meia largura, meia altura]. */
export const DIAMANTES: readonly (readonly [number, number, number])[] = [
  [-0.6, 7, 6],
  [140.4, 4.6, 3.9],
];

/** A coluna de brilhos sob o índice (x 10–23, y 61–111: livre em toda carta de número; a faixa começa em 118). */
export const Y_DA_ESTRELA = (i: number) => 67 + i * 12.5;

/**
 * Cintilas em volta da moldura (x em % da largura, y na caixa de 140, atraso em s): espadilha 2 e
 * copas 3, de luz; zap 6 estrelas douradas, maiores e mais demoradas, todas longe do índice (x 6–27,
 * y 6–60) e dos diamantes.
 */
export const CINTILAS: Readonly<Record<2 | 3 | 4, readonly { x: number; y: number; atraso: number }[]>> = {
  2: [
    { x: 50, y: -1, atraso: 0 },
    { x: -1, y: 34, atraso: 1.3 },
  ],
  3: [
    { x: 50, y: -1, atraso: 0 },
    { x: -1, y: 34, atraso: 0.85 },
    { x: -1, y: 104, atraso: 1.7 },
  ],
  4: [
    { x: 72, y: -7, atraso: 0 },
    { x: 104, y: 44, atraso: 0.4 },
    { x: -4, y: 82, atraso: 0.8 },
    { x: 104, y: 112, atraso: 1.2 },
    { x: 30, y: -7, atraso: 1.6 },
    { x: -3, y: 130, atraso: 2.0 },
  ],
};

/** Raios de rótulo antigo (o "sunburst" das embalagens de boteco), numa caixa −50..50. */
export function raios(quantos: number, abertura: number): string[] {
  const ponto = (graus: number) => {
    const a = (graus * Math.PI) / 180;
    return `${(Math.cos(a) * 50).toFixed(2)} ${(Math.sin(a) * 50).toFixed(2)}`;
  };
  return Array.from({ length: quantos }, (_, i) => {
    const meio = (i * 360) / quantos;
    const meia = (180 / quantos) * abertura;
    return `M0 0L${ponto(meio - meia)}L${ponto(meio + meia)}Z`;
  });
}

/**
 * Prisma, do rosa ao amarelo e de volta, sem passar pelo laranja (matiz 15° a 45°: o da dupla
 * laranja). O rosa e o amarelo nunca ficam lado a lado (o meio dos dois seria laranja), e a faixa
 * que passa não cobre o ouro da moldura (rosa por cima do ouro também dá laranja): só o creme.
 */
export const PRISMA: readonly string[] = ['#FF6FA8', '#B98BFF', '#8C9BFF', '#5FD8E0', '#7EDB8A', '#EEE36A'];

/** Uma parada de gradiente: [posição de 0 a 1, cor]. */
export type Parada = readonly [number, string];

/** Os gradientes de metal (lineares), por nome; viram `tc-cr-g-<nome>` na página. */
export const GRADIENTES: Readonly<Record<'bronze' | 'prata' | 'ouro' | 'lendaria' | 'prisma' | 'clara-3' | 'clara-4', { ate: readonly [number, number]; paradas: readonly Parada[] }>> = {
  bronze: { ate: [1, 1], paradas: [[0, '#5E3A1C'], [0.22, '#B07A45'], [0.38, '#F3D0A2'], [0.55, '#9A6234'], [0.75, '#DDA56C'], [1, '#6B4322']] },
  prata: { ate: [1, 1], paradas: [[0, '#6F7B84'], [0.2, '#C9D2D8'], [0.36, '#FFFFFF'], [0.55, '#98A4AC'], [0.75, '#E6ECF0'], [1, '#75818A']] },
  // O escuro do fim (#9A6A10 no protótipo, matiz 39°) subiu para 43°: fora da faixa do laranja.
  ouro: { ate: [1, 1], paradas: [[0, '#8A5A08'], [0.2, '#E0A820'], [0.36, '#FFF0B0'], [0.52, '#F2BF2E'], [0.72, '#FFE07A'], [1, '#8E6A0C']] },
  // Ouro vivo: mais amarelo, com mais faixas e um branco no meio (o ouro do copas puxa para o cobre);
  // os escuros ficam no ouro (matiz ≥ 44°).
  lendaria: {
    ate: [0.6, 1],
    paradas: [[0, '#FFF3C4'], [0.1, '#F2BF2E'], [0.22, '#8A6A00'], [0.36, '#E8C440'], [0.48, '#FFFFFF'], [0.58, '#FFE07A'], [0.72, '#9C7600'], [0.86, '#F2BF2E'], [1, '#6E5400']],
  },
  prisma: { ate: [1, 1], paradas: [...PRISMA, ...PRISMA.slice(0, -1).reverse()].map((cor, i, todas) => [i / (todas.length - 1), cor] as const) },
  // As cópias claras que pulsam por cima da moldura no laço (copas devagar, zap mais vivo).
  'clara-3': { ate: [1, 1], paradas: [[0, '#FFF3C2'], [0.4, '#FFFFFF'], [0.7, '#FFE89A'], [1, '#FFF8DC']] },
  'clara-4': { ate: [0.6, 1], paradas: [[0, '#FFFFFF'], [0.35, '#FFE59A'], [0.6, '#FFFFFF'], [1, '#FFE59A']] },
};

/** O gradiente de metal de cada força. */
export const METAL: Readonly<Record<ForcaDaManilha, 'bronze' | 'prata' | 'ouro' | 'lendaria'>> = { 1: 'bronze', 2: 'prata', 3: 'ouro', 4: 'lendaria' };

/** Os gradientes radiais (raios de luz, cintilas): [posição, cor, opacidade]. */
export const RADIAIS: Readonly<Record<'ouro' | 'creme' | 'cintila' | 'astro', readonly (readonly [number, string, number])[]>> = {
  ouro: [[0.12, '#FFF0B0', 0.95], [0.6, '#F2BF2E', 0.45], [1, '#F2BF2E', 0]],
  creme: [[0.12, '#FFFFFF', 0.95], [0.6, '#FFF1B8', 0.5], [1, '#FFE59A', 0]],
  cintila: [[0, '#FFFFFF', 0.85], [1, '#FFFFFF', 0]],
  astro: [[0, '#FFF6D8', 0.95], [0.45, '#FFE07A', 0.45], [1, '#F2BF2E', 0]],
};
