/**
 * Arremessos e carinhas (design [16], 2.10, 5.4, 5.5 e 7.7; etapa 10): a zoeira da mesa, que nunca
 * muda o jogo (não conta, não troca a vez, não entra no resumo). Puro e testado em Node, e só
 * importa o contrato da sala e os tipos: o servidor usa a parte dele sem levar a tela junto.
 *
 * - **Catálogo:** tomate, ovo, flor, chinelo e beijo (com alvo); rindo, susto, fogo, olhos, palmas e
 *   chorando (sem alvo). Os desenhos ficam em `arremessos/desenhos.ts`.
 * - **No servidor** (o contrato do passo 2b): `lerEfemero` aceita só `{ objeto, alvo }` com objeto do
 *   catálogo e alvo **sentado** (quem assiste nunca é alvo; ninguém joga em si mesmo) ou `{ emoji }`,
 *   e só com a partida andando; `LIMITE_DA_ZOEIRA` é a rede de segurança (o ritmo de verdade é o do
 *   celular). A sala repassa a todos; nada é gravado e a `versao` não muda.
 * - **Recusa silenciosa:** a recusa do canal efêmero não vira aviso na tela do Truco
 *   (`avisoQueImporta`), nem desfaz a jogada otimista.
 * - **No celular:** um arremesso a cada 3 s e uma carinha a cada 2 s (o anel enchendo); a **fila**
 *   espera o carimbo e a abertura da onze/ferro acabarem, põe no máximo 3 objetos no ar (o 4º espera
 *   até 2 s por uma vaga e, sem vaga, é descartado) e 4 carinhas.
 * - **Geometria:** o voo em arco (Bézier quadrática puxada para a borda da mesa, 30% da distância,
 *   650 ms acelerando no fim), as peças do acerto de cada objeto (até 24 px da plaquinha, tudo
 *   sumindo em 800 ms), a subida da carinha e a roda em volta da plaquinha. Só `transform` e
 *   `opacity`; com movimento reduzido, sem voo: o objeto aparece parado na plaquinha e some em 1 s.
 */
import { AUTOR_DA_SALA, AcaoInvalida, type Jogador, type LimiteDeEfemeros } from '../../core/sala/contrato';
import type { EstadoDoTruco, EventoVisivel, VisaoDoTruco } from './tipos';

/* ------------------------------------------------------------------ Catálogo */

export const OBJETOS = ['tomate', 'ovo', 'flor', 'chinelo', 'beijo'] as const;
export type Objeto = (typeof OBJETOS)[number];

export const EMOJIS = ['rindo', 'susto', 'fogo', 'olhos', 'palmas', 'chorando'] as const;
export type Emoji = (typeof EMOJIS)[number];

/** As peças que só aparecem no acerto (a mancha do tomate, a gema, o "POF!"…). */
export const PECAS_DO_ACERTO = ['mancha', 'escorre', 'gema', 'casca', 'petala', 'pof', 'batom', 'coracao'] as const;
export type PecaDoAcerto = (typeof PECAS_DO_ACERTO)[number];

/** Todo desenho da zoeira: os objetos, as carinhas e as peças do acerto. */
export type Desenho = Objeto | Emoji | PecaDoAcerto;

function doCatalogo<T extends string>(lista: readonly T[], valor: unknown): valor is T {
  return typeof valor === 'string' && (lista as readonly string[]).includes(valor);
}

/* ------------------------------------------------------------------ No servidor */

/** O que o celular manda e a sala repassa a todos (quem mandou incluso). */
export type MensagemDaZoeira = { objeto: Objeto; alvo: string } | { emoji: Emoji };

export const RECUSA_DO_FORMATO = 'Arremesso inválido.';
export const RECUSA_FORA_DA_PARTIDA = 'Arremessos e carinhas só com a partida andando.';
export const RECUSA_DO_ALVO = 'Só dá para jogar em quem está sentado.';
export const RECUSA_EM_SI_MESMO = 'Não dá para jogar em você mesmo.';
export const RECUSA_DE_QUEM_NAO_ENTROU = 'Entre na sala para arremessar.';

/**
 * Valida um arremesso ou uma carinha (o `RegrasOnline.lerEfemero` do Truco) e devolve só o que a
 * sala repassa (os campos a mais ficam de fora). Lança `AcaoInvalida` para recusar: a sala descarta,
 * e o celular não mostra a recusa (`avisoQueImporta`).
 */
export function lerEfemero(entrada: unknown, estado: EstadoDoTruco, autor: string, jogadores: readonly Jogador[]): MensagemDaZoeira {
  if (!jogadores.some((j) => j.id === autor)) throw new AcaoInvalida(RECUSA_DE_QUEM_NAO_ENTROU);
  if (estado.fase !== 'partida') throw new AcaoInvalida(RECUSA_FORA_DA_PARTIDA);
  if (typeof entrada !== 'object' || entrada === null || Array.isArray(entrada)) throw new AcaoInvalida(RECUSA_DO_FORMATO);
  const m = entrada as Record<string, unknown>;
  if (m.emoji !== undefined) {
    if (!doCatalogo(EMOJIS, m.emoji)) throw new AcaoInvalida(RECUSA_DO_FORMATO);
    return { emoji: m.emoji };
  }
  if (!doCatalogo(OBJETOS, m.objeto) || typeof m.alvo !== 'string') throw new AcaoInvalida(RECUSA_DO_FORMATO);
  if (m.alvo === autor) throw new AcaoInvalida(RECUSA_EM_SI_MESMO);
  if (!estado.lugares.includes(m.alvo)) throw new AcaoInvalida(RECUSA_DO_ALVO);
  return { objeto: m.objeto, alvo: m.alvo };
}

/**
 * O limite do servidor, por conexão (a rede de segurança, 7.7): o celular já segura um arremesso a
 * cada 3 s e uma carinha a cada 2 s (até 50 por minuto, os dois juntos), e este limite nunca corta
 * esse ritmo, nem com a rede atrasando uma mensagem e adiantando a seguinte. Corta quem passa por
 * cima do celular: uma rajada de 4 e depois uma por segundo, no máximo 60 por minuto.
 */
export const LIMITE_DA_ZOEIRA: Readonly<LimiteDeEfemeros> = { intervaloMs: 1_000, rajada: 4, porMinuto: 60 };

/* ------------------------------------------------------------------ Recusa silenciosa */

/**
 * As recusas do canal efêmero: as do `lerEfemero` e as da própria sala (`efemeroDe` em
 * src/core/sala/motor.ts, o limite de taxa e a falha inesperada). O teste confere que são as
 * mesmas da sala.
 */
export const RECUSAS_DA_ZOEIRA: ReadonlySet<string> = new Set([
  RECUSA_DO_FORMATO,
  RECUSA_FORA_DA_PARTIDA,
  RECUSA_DO_ALVO,
  RECUSA_EM_SI_MESMO,
  RECUSA_DE_QUEM_NAO_ENTROU,
  'Calma! Espere um pouquinho antes de mandar outra.',
  'Algo deu errado com essa mensagem.',
  'Este jogo não aceita mensagens rápidas.',
]);

/**
 * A recusa do canal efêmero fica em silêncio no Truco: o aviso que importa continua o de antes
 * (`anterior`), sem aviso na tela e sem desfazer a jogada otimista ou o toque firme.
 */
export function avisoQueImporta<A extends { mensagem: string }>(anterior: A | null, aviso: A | null): A | null {
  return aviso !== null && RECUSAS_DA_ZOEIRA.has(aviso.mensagem) ? anterior : aviso;
}

/* ------------------------------------------------------------------ O ritmo no celular */

/** Um arremesso a cada 3 s e uma carinha a cada 2 s, por pessoa ([16]). */
export const INTERVALO_DO_ARREMESSO_MS = 3_000;
export const INTERVALO_DA_CARINHA_MS = 2_000;

/** Quanto falta (ms) para mandar de novo: 0, já pode. O anel enche nesse tempo; tocar antes não faz nada. */
export function esperaParaMandar(ultimo: number | null, agora: number, intervalo: number): number {
  if (ultimo === null) return 0;
  return Math.max(0, Math.min(intervalo, ultimo + intervalo - agora));
}

/* ------------------------------------------------------------------ Lendo o que a sala repassou */

/** Um arremesso ou uma carinha, já do ponto de vista desta mesa. */
export type ZoeiraNaMesa =
  | { tipo: 'objeto'; objeto: Objeto; quem: string; de: number | null; alvo: number; em: number }
  | { tipo: 'emoji'; emoji: Emoji; quem: string; de: number | null; em: number };

/** O lugar de alguém na mesa (null: está assistindo, ou nem está na mesa). */
function lugarDoId(visao: VisaoDoTruco, id: string): number | null {
  const lugar = visao.lugares.findIndex((l) => l.id === id);
  return lugar < 0 ? null : lugar;
}

/**
 * Lê um efêmero da sala (vem da rede: com cuidado). `de`: o lugar de quem mandou (null: quem assiste,
 * que arremessa "da plateia"); `alvo`: o lugar de quem leva. Fica de fora o que é da própria sala (o
 * aviso de volta), o que não é da partida e o arremesso em quem já não está sentado.
 */
export function lerZoeira(efemero: { de: string; em: number; dados: unknown }, visao: VisaoDoTruco): ZoeiraNaMesa | null {
  if (efemero.de === AUTOR_DA_SALA || visao.fase !== 'partida' || typeof efemero.dados !== 'object' || efemero.dados === null) return null;
  const dados = efemero.dados as Record<string, unknown>;
  const de = lugarDoId(visao, efemero.de);
  if (doCatalogo(EMOJIS, dados.emoji)) return { tipo: 'emoji', emoji: dados.emoji, quem: efemero.de, de, em: efemero.em };
  if (!doCatalogo(OBJETOS, dados.objeto) || typeof dados.alvo !== 'string') return null;
  const alvo = lugarDoId(visao, dados.alvo);
  if (alvo === null || alvo === de) return null;
  return { tipo: 'objeto', objeto: dados.objeto, quem: efemero.de, de, alvo, em: efemero.em };
}

/** Em quem eu posso jogar: na partida, qualquer um sentado, menos eu ([16]). */
export function podeArremessarEm(visao: VisaoDoTruco, lugar: number): boolean {
  const id = visao.lugares[lugar]?.id ?? null;
  return visao.fase === 'partida' && id !== null && id !== visao.eu;
}

/* ------------------------------------------------------------------ A espera do carimbo */

/** Quanto cada carimbo grande fica na mesa (Carimbo.tsx), com a entrada e a saída. */
export interface TemposDosCarimbos {
  /** O ponto comum: o carimbo entra este tanto depois do `em` do evento (5.1). */
  atraso: number;
  grito: number;
  resposta: number;
  onze: number;
  ferro: number;
  saida: number;
}

/**
 * Até quando (relógio da sala) os arremessos e as carinhas esperam ([16]): o carimbo de um grito
 * (TRUCO!, SEIS!, NOVE!, DOZE!), de uma resposta (ACEITO!, CORREU, CORRERAM) e a abertura da mão de
 * onze e da de ferro. Os avisos pequenos e o carimbo do fim da mão não seguram nada: são aviso, não
 * pico, e a mesa quer jogar o tomate bem na hora em que perde a mão. -Infinity: nada segura.
 */
export function carimboSeguraAte(eventos: readonly EventoVisivel[], tempos: TemposDosCarimbos): number {
  let ate = -Infinity;
  for (const e of eventos) {
    const fica =
      e.tipo === 'pediu'
        ? tempos.grito
        : e.tipo === 'respondeu' || (e.tipo === 'decidiu' && !e.jogar)
          ? tempos.resposta
          : e.tipo === 'onze'
            ? tempos.onze
            : e.tipo === 'ferro'
              ? tempos.ferro
              : null;
    if (fica !== null) ate = Math.max(ate, e.em + tempos.atraso + fica + tempos.saida);
  }
  return ate;
}

/* ------------------------------------------------------------------ A fila do celular */

/** No máximo 3 objetos no ar na mesa inteira ([16]); as carinhas, 4. */
export const OBJETOS_NO_AR = 3;
export const CARINHAS_NO_AR = 4;
/** Sem vaga, o que chegou espera até isto (depois do carimbo, se havia um) e é descartado. */
export const ESPERA_POR_VAGA_MS = 2_000;
/** Nada espera mais que isto, por motivo nenhum: a zoeira atrasada perde a graça. */
export const ESPERA_MAXIMA_MS = 5_000;

export interface NaFila<T> {
  item: T;
  /** Objeto (conta nos 3 no ar) ou carinha. */
  objeto: boolean;
  /** Quando chegou (no relógio que a tela usar, o mesmo de `agora`). */
  chegou: number;
}

export interface FilaDaZoeira<T> {
  esperando: readonly NaFila<T>[];
  /** O que está na tela, até quando. */
  noAr: readonly { objeto: boolean; ate: number }[];
}

export function filaVazia<T>(): FilaDaZoeira<T> {
  return { esperando: [], noAr: [] };
}

export function entrarNaFila<T>(fila: FilaDaZoeira<T>, item: T, objeto: boolean, agora: number): FilaDaZoeira<T> {
  return { ...fila, esperando: [...fila.esperando, { item, objeto, chegou: agora }] };
}

export interface PassoDaFila<T> {
  fila: FilaDaZoeira<T>;
  /** Sai agora, nesta ordem. */
  lancar: T[];
  /** Esperou demais: some sem aparecer. */
  descartar: T[];
  /** Quando olhar a fila de novo (null: nada esperando). */
  acordarEm: number | null;
}

/**
 * Anda a fila: o que espera sai na ordem em que chegou, se nenhum carimbo segura (`seguraAte`) e
 * há vaga para o tipo dele; o 4º objeto espera até `ESPERA_POR_VAGA_MS` por uma vaga e, sem vaga, é
 * descartado. `duracoes`: quanto cada um fica na tela (ocupando a vaga).
 */
export function andarAFila<T>(fila: FilaDaZoeira<T>, agora: number, seguraAte: number, duracoes: { objeto: number; carinha: number }): PassoDaFila<T> {
  let noAr = fila.noAr.filter((n) => n.ate > agora);
  const esperando: NaFila<T>[] = [];
  const lancar: T[] = [];
  const descartar: T[] = [];
  let acordarEm = Infinity;
  for (const w of fila.esperando) {
    const limite = w.chegou + ESPERA_MAXIMA_MS;
    if (agora >= limite) {
      descartar.push(w.item);
      continue;
    }
    if (agora < seguraAte) {
      esperando.push(w);
      acordarEm = Math.min(acordarEm, seguraAte, limite);
      continue;
    }
    const mesmos = noAr.filter((n) => n.objeto === w.objeto);
    if (mesmos.length < (w.objeto ? OBJETOS_NO_AR : CARINHAS_NO_AR)) {
      lancar.push(w.item);
      noAr = [...noAr, { objeto: w.objeto, ate: agora + (w.objeto ? duracoes.objeto : duracoes.carinha) }];
      continue;
    }
    const desistir = Math.min(Math.max(w.chegou, seguraAte) + ESPERA_POR_VAGA_MS, limite);
    if (agora >= desistir) {
      descartar.push(w.item);
      continue;
    }
    esperando.push(w);
    acordarEm = Math.min(acordarEm, desistir, ...mesmos.map((n) => n.ate));
  }
  return { fila: { esperando, noAr }, lancar, descartar, acordarEm: acordarEm === Infinity ? null : acordarEm };
}

/* ------------------------------------------------------------------ Geometria: o voo (5.4) */

export interface Ponto {
  x: number;
  y: number;
}

export interface Caixa {
  largura: number;
  altura: number;
}

/** Um quadro da animação de uma peça: só `transform` (posição, giro, escala) e `opacity`. */
export interface Quadro {
  offset: number;
  x: number;
  y: number;
  giro: number;
  escalaX: number;
  escalaY: number;
  opacidade: number;
}

/** Uma peça na camada: um desenho, o tamanho (px) e os quadros (px, na caixa da camada). */
export interface PecaAnimada {
  desenho: Desenho;
  tamanho: number;
  quadros: Quadro[];
  /** Quando começa, depois do arremesso sair (ms); antes, invisível. */
  atraso: number;
  duracao: number;
}

export const DURACAO_DO_VOO_MS = 650;
export const DURACAO_DO_ACERTO_MS = 800;
export const DURACAO_DA_CARINHA_MS = 1_200;
/** Com movimento reduzido: o objeto parado na plaquinha some em 1 s (5.5). */
export const DURACAO_PARADO_MS = 1_000;
/** A curva passa a 30% da distância da reta, no meio (5.4). */
export const ALTURA_DO_ARCO = 0.3;
/** O voo e a roda ficam a esta distância da borda da camada. */
const MARGEM = 16;
/** Quantos quadros o voo tem (entre eles, reto): o bastante para a curva ficar redonda. */
const QUADROS_DO_VOO = 12;
/** O objeto voando e a carinha, em relação ao diâmetro da plaquinha. */
const OBJETO_NO_VOO = 0.8;
const CARINHA_NO_AR = 0.9;

/** Quanto dá para andar de `p` na direção `(nx, ny)` sem sair da caixa (com a margem). */
function alcance(p: Ponto, nx: number, ny: number, caixa: Caixa): number {
  let k = Infinity;
  if (nx > 0) k = Math.min(k, (caixa.largura - MARGEM - p.x) / nx);
  if (nx < 0) k = Math.min(k, (MARGEM - p.x) / nx);
  if (ny > 0) k = Math.min(k, (caixa.altura - MARGEM - p.y) / ny);
  if (ny < 0) k = Math.min(k, (MARGEM - p.y) / ny);
  return Math.max(0, k);
}

/**
 * O ponto de controle da curva (Bézier quadrática): no meio da reta, puxado na perpendicular para o
 * lado de fora (longe do `centro` da mesa), a 2 × 30% da distância (a curva passa a 30% da reta). Se
 * a reta passa pelo centro, o lado é `lado`. Nunca sai da caixa: a curva fica dentro do triângulo.
 */
export function controleDoVoo(de: Ponto, para: Ponto, centro: Ponto, caixa: Caixa, lado: 1 | -1): Ponto {
  const meio = { x: (de.x + para.x) / 2, y: (de.y + para.y) / 2 };
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia < 1) return meio;
  const fora = (meio.x - centro.x) * (-dy / distancia) + (meio.y - centro.y) * (dx / distancia);
  const sinal = Math.abs(fora) < 8 ? lado : Math.sign(fora);
  const nx = (-dy / distancia) * sinal;
  const ny = (dx / distancia) * sinal;
  const k = Math.min(2 * ALTURA_DO_ARCO * distancia, alcance(meio, nx, ny, caixa));
  return { x: meio.x + nx * k, y: meio.y + ny * k };
}

export function pontoNaCurva(de: Ponto, controle: Ponto, para: Ponto, t: number): Ponto {
  const u = 1 - t;
  return { x: u * u * de.x + 2 * u * t * controle.x + t * t * para.x, y: u * u * de.y + 2 * u * t * controle.y + t * t * para.y };
}

/** Leve aceleração no fim (5.4): o tempo `u` (0 a 1) vira o ponto `t` da curva. */
function acelerando(u: number): number {
  return 0.6 * u + 0.4 * u * u;
}

/** O giro de cada objeto no voo ([16]): o tomate devagar, o ovo rápido, a flor balança, o chinelo dá duas voltas, o beijo vai reto. */
function giroNoVoo(objeto: Objeto, u: number, lado: 1 | -1): number {
  switch (objeto) {
    case 'tomate':
      return 200 * u * lado;
    case 'ovo':
      return 900 * u * lado;
    case 'chinelo':
      return 720 * u * lado;
    case 'flor':
      return 18 * Math.sin(2 * Math.PI * u);
    case 'beijo':
      return 0;
  }
}

/** Os quadros do voo: de quem jogou até a plaquinha do alvo, pela curva. */
export function quadrosDoVoo(objeto: Objeto, de: Ponto, para: Ponto, controle: Ponto, lado: 1 | -1): Quadro[] {
  return Array.from({ length: QUADROS_DO_VOO + 1 }, (_, i) => {
    const u = i / QUADROS_DO_VOO;
    const p = pontoNaCurva(de, controle, para, acelerando(u));
    const escala = objeto === 'beijo' ? 1 + 0.12 * Math.sin(Math.PI * u) : 1.15 - 0.15 * u;
    return { offset: u, x: p.x, y: p.y, giro: giroNoVoo(objeto, u, lado), escalaX: escala, escalaY: escala, opacidade: i === 0 ? 0 : 1 };
  });
}

/* ------------------------------------------------------------------ O acerto, na plaquinha ([16]) */

/** Um quadro do acerto, na medida da plaquinha: posição em diâmetros a partir do meio do avatar. */
interface QuadroRelativo {
  offset: number;
  x: number;
  y: number;
  opacidade: number;
  giro: number;
  escala: number;
  escalaY: number;
}

export interface PecaDoAcertoRelativa {
  desenho: Desenho;
  /** Em diâmetros do avatar. */
  tamanho: number;
  quadros: readonly QuadroRelativo[];
}

function q(offset: number, x: number, y: number, opacidade: number, giro = 0, escala = 1, escalaY = escala): QuadroRelativo {
  return { offset, x, y, opacidade, giro, escala, escalaY };
}

/** Uma pétala que voa para (dx, dy) e cai. */
function petala(dx: number, dy: number, giro: number): PecaDoAcertoRelativa {
  return { desenho: 'petala', tamanho: 0.3, quadros: [q(0, 0, -0.05, 0), q(0.1, 0, -0.05, 1), q(0.5, dx, dy, 1, giro), q(1, dx * 1.1, dy + 0.28, 0, giro * 1.6)] };
}

/** Um coraçãozinho do estouro do beijo. */
function coracaozinho(dx: number, dy: number): PecaDoAcertoRelativa {
  const [x0, y0] = [0.04, -0.52];
  return { desenho: 'coracao', tamanho: 0.2, quadros: [q(0, x0, y0, 0, 0, 0.5), q(0.62, x0, y0, 0, 0, 0.5), q(0.7, x0 + dx * 0.3, y0 + dy * 0.3, 1), q(1, x0 + dx, y0 + dy, 0)] };
}

/** Meia casca do ovo, quebrando para um lado. */
function casca(lado: 1 | -1): PecaDoAcertoRelativa {
  return {
    desenho: 'casca',
    tamanho: 0.5,
    quadros: [q(0, 0.05 * lado, -0.05, 1), q(0.55, 0.42 * lado, -0.3, 1, 80 * lado), q(0.75, 0.46 * lado, -0.2, 0, 100 * lado), q(1, 0.46 * lado, -0.2, 0, 100 * lado)],
  };
}

/**
 * O acerto de cada objeto ([16]), em ~0,8 s, sempre sumindo no fim: a mancha vermelha escorrendo
 * (tomate); a casca quebrando e a gema escorrendo (ovo); a flor caindo na frente e soltando pétalas;
 * o "POF!" com a plaquinha balançando (chinelo); a marca de batom e um coração que estoura (beijo).
 * No máximo 5 peças por acerto; nada passa de 24 px da plaquinha.
 */
export const ACERTOS: Readonly<Record<Objeto, { pecas: readonly PecaDoAcertoRelativa[]; balanca: boolean }>> = {
  tomate: {
    balanca: false,
    pecas: [
      { desenho: 'mancha', tamanho: 1.35, quadros: [q(0, 0, 0, 0, 0, 0.35), q(0.12, 0, 0, 1, 0, 1.1), q(0.25, 0, 0, 1), q(0.7, 0, 0.02, 1), q(1, 0, 0.04, 0)] },
      { desenho: 'escorre', tamanho: 0.9, quadros: [q(0, 0, 0.22, 0), q(0.15, 0, 0.22, 1), q(0.7, 0, 0.34, 1, 0, 1, 1.25), q(1, 0, 0.38, 0, 0, 1, 1.3)] },
    ],
  },
  ovo: {
    balanca: false,
    pecas: [
      { desenho: 'gema', tamanho: 1.25, quadros: [q(0, 0, 0, 0, 0, 0.4), q(0.12, 0, 0, 1, 0, 1.08), q(0.25, 0, 0, 1), q(0.7, 0, 0.06, 1), q(1, 0, 0.1, 0)] },
      casca(-1),
      casca(1),
    ],
  },
  flor: {
    balanca: false,
    pecas: [
      { desenho: 'flor', tamanho: 0.95, quadros: [q(0, 0, -0.12, 1, -8), q(0.3, 0.02, 0.18, 1, 12), q(0.65, 0.03, 0.32, 1, 22), q(1, 0.03, 0.36, 0, 26)] },
      petala(-0.5, -0.25, -40),
      petala(0.5, -0.2, 50),
      petala(-0.36, 0.12, 30),
      petala(0.4, 0.16, -35),
    ],
  },
  chinelo: {
    balanca: true,
    pecas: [
      { desenho: 'chinelo', tamanho: 0.95, quadros: [q(0, 0, -0.05, 1, -30, 1.25), q(0.12, 0, 0, 1, -12, 0.92), q(0.25, 0, 0, 1, -14), q(0.7, 0, 0.04, 1, -14), q(1, 0, 0.08, 0, -14)] },
      // O "POF!" estoura ao lado, por cima do chinelo sem tampá-lo.
      { desenho: 'pof', tamanho: 1, quadros: [q(0, 0.28, -0.28, 0, -6, 0.4), q(0.15, 0.28, -0.28, 1, -6, 1.05), q(0.45, 0.28, -0.28, 1, -6, 1.12), q(0.6, 0.28, -0.28, 0, -6, 1.15), q(1, 0.28, -0.28, 0, -6, 1.15)] },
    ],
  },
  beijo: {
    balanca: false,
    pecas: [
      { desenho: 'batom', tamanho: 0.95, quadros: [q(0, 0, 0, 0, -8, 1.4), q(0.12, 0, 0, 1, -8, 0.95), q(0.25, 0, 0, 1, -8), q(0.75, 0, 0, 1, -8), q(1, 0, 0, 0, -8)] },
      { desenho: 'coracao', tamanho: 0.45, quadros: [q(0, 0, -0.1, 0, 0, 0.5), q(0.15, 0, -0.18, 1, 0, 0.8), q(0.6, 0.04, -0.5, 1, 0, 1.15), q(0.72, 0.04, -0.52, 0, 0, 1.5), q(1, 0.04, -0.52, 0, 0, 1.5)] },
      coracaozinho(-0.28, -0.18),
      coracaozinho(0.3, -0.14),
      coracaozinho(0.02, -0.3),
    ],
  },
};

/** A plaquinha balança com o chinelo ("pof"): só o giro do avatar, perdendo força (graus). */
export const BALANCO_DO_CHINELO: readonly number[] = [0, -14, 11, -7, 4, -2, 0];
export const DURACAO_DO_BALANCO_MS = 600;

/** As peças do acerto de `objeto` na plaquinha (meio `centro`, `diametro` px), começando em `atraso`. */
export function pecasDoAcerto(objeto: Objeto, centro: Ponto, diametro: number, atraso: number): PecaAnimada[] {
  return ACERTOS[objeto].pecas.map((peca) => ({
    desenho: peca.desenho,
    tamanho: peca.tamanho * diametro,
    atraso,
    duracao: DURACAO_DO_ACERTO_MS,
    quadros: peca.quadros.map((r) => ({
      offset: r.offset,
      x: centro.x + r.x * diametro,
      y: centro.y + r.y * diametro,
      giro: r.giro,
      escalaX: r.escala,
      escalaY: r.escalaY,
      opacidade: r.opacidade,
    })),
  }));
}

/** Um arremesso na tela: as peças e, no chinelo, quando a plaquinha balança. */
export interface ArremessoNaTela {
  pecas: PecaAnimada[];
  /** Quando (ms depois de sair) a plaquinha do alvo balança; null: não balança. */
  balancaEm: number | null;
  /** Quanto tudo fica na tela. */
  duracao: number;
}

/**
 * O arremesso inteiro, do ponto de vista desta tela: o voo de `de` até `para` (a plaquinha do alvo,
 * de `diametro` px) e o acerto. Com movimento reduzido (5.5), sem voo: o objeto aparece parado na
 * plaquinha e some em 1 s.
 */
export function arremessoNaTela(
  objeto: Objeto,
  voo: { de: Ponto; para: Ponto; centro: Ponto; caixa: Caixa; diametro: number; lado: 1 | -1 },
  reduzido: boolean,
): ArremessoNaTela {
  const tamanho = OBJETO_NO_VOO * voo.diametro;
  const parado = (x: number, y: number) => ({ x, y, giro: 0, escalaX: 1, escalaY: 1 });
  if (reduzido) {
    const { x, y } = voo.para;
    const quadros = [0, 0.15, 0.75, 1].map((offset, i) => ({ offset, ...parado(x, y), opacidade: i === 1 || i === 2 ? 1 : 0 }));
    return { pecas: [{ desenho: objeto, tamanho, quadros, atraso: 0, duracao: DURACAO_PARADO_MS }], balancaEm: null, duracao: DURACAO_PARADO_MS };
  }
  const controle = controleDoVoo(voo.de, voo.para, voo.centro, voo.caixa, voo.lado);
  const noAr: PecaAnimada = { desenho: objeto, tamanho, quadros: quadrosDoVoo(objeto, voo.de, voo.para, controle, voo.lado), atraso: 0, duracao: DURACAO_DO_VOO_MS };
  return {
    pecas: [noAr, ...pecasDoAcerto(objeto, voo.para, voo.diametro, DURACAO_DO_VOO_MS)],
    balancaEm: ACERTOS[objeto].balanca ? DURACAO_DO_VOO_MS : null,
    duracao: DURACAO_DO_VOO_MS + DURACAO_DO_ACERTO_MS,
  };
}

/** Quanto a carinha sobe (em diâmetros): 2,2, menos perto do alto da mesa (sem passar da borda), nunca menos de 0,8. */
export const SUBIDA_DA_CARINHA = 2.2;
const SUBIDA_MINIMA = 0.8;

/**
 * A carinha sobe como um balão de quem mandou ([16]): cresce um pouco, balança de leve e some em
 * ~1,2 s, subindo até 2,2 diâmetros (menos, perto do alto da mesa, para sumir antes da borda). Com
 * movimento reduzido, só aparece e esmaece no lugar.
 */
export function carinhaNaTela(emoji: Emoji, de: Ponto, diametro: number, lado: 1 | -1, reduzido: boolean): PecaAnimada {
  const tamanho = CARINHA_NO_AR * diametro;
  const subida = Math.min(SUBIDA_DA_CARINHA, Math.max(SUBIDA_MINIMA, de.y / diametro - 0.45));
  const quadro = (offset: number, dx: number, parte: number, escala: number, opacidade: number): Quadro => ({
    offset,
    x: de.x + dx * diametro * lado,
    y: de.y - parte * subida * diametro,
    giro: 0,
    escalaX: escala,
    escalaY: escala,
    opacidade,
  });
  const quadros = reduzido
    ? [quadro(0, 0, 0, 1, 0), quadro(0.12, 0, 0, 1, 1), quadro(0.75, 0, 0, 1, 1), quadro(1, 0, 0, 1, 0)]
    : [quadro(0, 0, 0, 0.6, 0), quadro(0.15, 0.05, 0.16, 1.05, 1), quadro(0.5, -0.1, 0.55, 1.15, 1), quadro(0.8, 0.05, 0.82, 1.2, 1), quadro(1, 0, 1, 1.25, 0)];
  return { desenho: emoji, tamanho, quadros, atraso: 0, duracao: DURACAO_DA_CARINHA_MS };
}

/** Quanto um objeto e uma carinha ocupam a vaga na fila (ms). */
export function duracoesNaTela(reduzido: boolean): { objeto: number; carinha: number } {
  return { objeto: reduzido ? DURACAO_PARADO_MS : DURACAO_DO_VOO_MS + DURACAO_DO_ACERTO_MS, carinha: DURACAO_DA_CARINHA_MS };
}

/** Um número de 0 a 1 que sai sempre igual do mesmo texto (FNV-1a). */
function espalhar(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193);
  return (h >>> 0) / 4294967296;
}

/**
 * De onde sai o arremesso de quem assiste: da borda de baixo da tela, "da plateia" ([16]), cada um
 * sempre do mesmo ponto (pelo id), entre 20% e 80% da largura, um pouco para fora da camada.
 */
export function origemDaPlateia(quem: string, caixa: Caixa): Ponto {
  return { x: caixa.largura * (0.2 + 0.6 * espalhar(quem)), y: caixa.altura + 20 };
}

/** O lado da curva quando a reta passa pelo centro: igual para o mesmo arremesso, variando entre um e outro. */
export function ladoDoArremesso(em: number): 1 | -1 {
  return Math.abs(Math.round(em)) % 2 === 0 ? 1 : -1;
}

/* ------------------------------------------------------------------ A roda em volta da plaquinha ([16]) */

/** Os objetos da roda: 48 px cada ([16], 6), com folga entre eles, num arco desta distância. */
export const TAMANHO_NA_RODA = 48;
const FOLGA_NA_RODA = 8;
export const RAIO_DA_RODA = 84;

/**
 * Onde fica cada objeto da roda (o meio de cada um, na caixa do tampo): num arco em volta do avatar
 * (`centro`), virado para o meio da mesa (`mesa`), um ao lado do outro, sem sair da caixa. Perto da
 * borda (a plaquinha do lado, em 320 px), o arco gira para dentro da tela, de 5 em 5 graus, até
 * caber; sem espaço nem assim, os objetos ficam encostados; e, no último caso, presos à borda.
 */
export function posicoesDaRoda(centro: Ponto, mesa: Ponto, caixa: Caixa, quantos: number): Ponto[] {
  const base = Math.atan2(mesa.y - centro.y, mesa.x - centro.x);
  const metade = TAMANHO_NA_RODA / 2 + 4;
  const cabe = (p: Ponto) => p.x >= metade && p.x <= caixa.largura - metade && p.y >= metade && p.y <= caixa.altura - metade;
  const arco = (meio: number, folga: number) => {
    const passo = 2 * Math.asin((TAMANHO_NA_RODA + folga) / (2 * RAIO_DA_RODA));
    return Array.from({ length: quantos }, (_, i) => {
      const angulo = meio + (i - (quantos - 1) / 2) * passo;
      return { x: centro.x + Math.cos(angulo) * RAIO_DA_RODA, y: centro.y + Math.sin(angulo) * RAIO_DA_RODA };
    });
  };
  for (const folga of [FOLGA_NA_RODA, 0]) {
    // 0, +5°, -5°, +10°, -10°… até 90° para cada lado.
    for (let k = 0; k <= 36; k++) {
      const desvio = (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 5 * Math.PI) / 180;
      const pontos = arco(base + desvio, folga);
      if (pontos.every(cabe)) return pontos;
    }
  }
  return arco(base, FOLGA_NA_RODA).map((p) => ({
    x: Math.min(Math.max(p.x, metade), caixa.largura - metade),
    y: Math.min(Math.max(p.y, metade), caixa.altura - metade),
  }));
}

/** O "Pedir o lugar" tem a altura de um botão pequeno (44 px). */
const ALTURA_DO_PEDIDO = 44;

/**
 * O "Pedir o lugar" de quem assiste ([14]): além do objeto do meio da roda (`posicoes`, de
 * `posicoesDaRoda`), na mesma direção, sem sair da caixa e sem encostar em nenhum objeto (`largura`:
 * a do botão). Se encosta, vai mais longe e gira um pouco, até achar lugar.
 */
export function posicaoDoPedido(centro: Ponto, posicoes: readonly Ponto[], caixa: Caixa, largura: number): Ponto {
  const meio = posicoes[Math.floor(posicoes.length / 2)] ?? { x: centro.x, y: centro.y + 1 };
  const base = Math.atan2(meio.y - centro.y, meio.x - centro.x);
  const meiaLargura = largura / 2;
  const meiaAltura = ALTURA_DO_PEDIDO / 2;
  const naCaixa = (x: number, y: number): Ponto => ({
    x: Math.min(Math.max(x, meiaLargura + 6), caixa.largura - meiaLargura - 6),
    y: Math.min(Math.max(y, meiaAltura + 6), caixa.altura - meiaAltura - 6),
  });
  // O botão (um retângulo) e um objeto (um círculo de 48 px), com 4 px de folga.
  const livre = (p: Ponto) =>
    posicoes.every((o) => {
      const x = Math.min(Math.max(o.x, p.x - meiaLargura), p.x + meiaLargura);
      const y = Math.min(Math.max(o.y, p.y - meiaAltura), p.y + meiaAltura);
      return Math.hypot(o.x - x, o.y - y) >= TAMANHO_NA_RODA / 2 + 4;
    });
  let primeiro: Ponto | null = null;
  for (let longe = RAIO_DA_RODA + TAMANHO_NA_RODA / 2 + 34; longe <= 260; longe += 20) {
    for (const desvio of [0, 15, -15, 30, -30, 45, -45]) {
      const angulo = base + (desvio * Math.PI) / 180;
      const p = naCaixa(centro.x + Math.cos(angulo) * longe, centro.y + Math.sin(angulo) * longe);
      primeiro ??= p;
      if (livre(p)) return p;
    }
  }
  return primeiro!;
}
