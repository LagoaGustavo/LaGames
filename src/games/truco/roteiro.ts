/**
 * O roteiro dos efeitos da mesa (design 5.1, 5.2, 5.3, 5.6 e 5.7; plano da Fase 5, etapa 11), puro
 * e testado em Node: dos eventos novos da visão saem os sons, as vibrações e os efeitos que tocam em
 * todos os celulares, cada um com o seu ponto no relógio da sala. Quem toca e anima é a tela
 * (componentes/EfeitosDaMesa.tsx, o voo da carta em Mesa.tsx, a lousa); aqui só se decide.
 *
 * - **Quando** (5.1): S2 e S3 (gritos, respostas, vaza, giz, mão de onze e de ferro, quem senta, o
 *   fim) no ponto comum, `em + ATRASO_COMUM_MS`; S1 (dar as cartas) na hora em que o estado chega
 *   (o ponto é o `em`). Chegou atrasado: até `ATRASO_COM_SOM_MS` depois do ponto, toca já; mais que
 *   isso, só a imagem, sem som (um grito fora de hora soa como eco); mais de `ATRASO_MAXIMO_MS`
 *   (quem reconectou), nada: a mesa aparece pronta.
 * - **Uma jogada, uma resposta** (5.2): a última carta pode fechar a vaza, a mão e a partida de uma
 *   vez: a carta pousa (o voo, Mesa.tsx), a vaza aos 450 ms, o giz de cada tento aos 900 ms (90 ms
 *   entre eles); com o fim da partida no meio, só ele (a tela do fim toca o dela). Correu: sem
 *   vaza, o `corro`, as cartas de quem correu viram e os tentos. Melou nas três: o `melou` e
 *   nenhum giz.
 * - **Quem ouve** (5.6): todos ouvem o mesmo; a carta comum dos outros a 60%; o "toc" da vez, só
 *   quem joga. **Quem vibra** (5.7): o pedido, só a dupla desafiada; a mão de onze, só a dupla com
 *   11; ganhou a mão, a dupla que ganhou; o fim, todos. No máximo uma vibração por evento.
 */
import { ATRASO_COMUM_MS, ATRASO_COM_SOM_MS, ATRASO_MAXIMO_MS, type Momento } from './anuncios';
import { VAZA_NA_MESA_MS, ehMinhaVez, lugaresGanhando } from './consultas';
import { forcaNaMao } from './manilhas/roteiro';
import type { Carta } from './motor/cartas';
import { duplaDe, type Dupla } from './motor/placar';
import type { NomeDoSom } from './som';
import type { EventoVisivel, JogadaVisivel, VisaoDoTruco } from './tipos';

/** O voo da carta jogada (5.3): do lugar de quem jogou até a frente dele no centro. */
export const VOO_DA_CARTA_MS = 260;
/**
 * O voo mais curto da carta dos outros: o estado chega depois do `em` (a rede), e o voo encurta
 * para a carta pousar no ponto comum, igual em todos os celulares (o tapa e o zap são S2, 5.1).
 */
export const VOO_MINIMO_MS = 160;
/** A vaza depois do ponto comum (5.2): o som e a vencedora em destaque. */
export const VAZA_DEPOIS_MS = 450;
/** O giz dos tentos depois do ponto comum (5.2), um risco a cada `ENTRE_RISCOS_MS`. */
export const GIZ_DEPOIS_MS = 900;
export const ENTRE_RISCOS_MS = 90;
/** A vaza recolhida (5.3): as cartas deslizam para quem levou e somem antes de a mesa limpar. */
export const RECOLHER_MS = 450;
/** Dar as cartas (5.3): o embaralhar, depois 12 cartas, uma a cada 60 ms, e a vira no fim. */
export const DAR_DEPOIS_MS = 300;
export const ENTRE_CARTAS_DADAS_MS = 60;
export const CARTAS_DADAS = 12;
export const VIRA_DEPOIS_MS = DAR_DEPOIS_MS + CARTAS_DADAS * ENTRE_CARTAS_DADAS_MS + 40;
/** A carta comum dos outros toca a 60% (decisão 16: 5 aparelhos não somam um estrondo). */
export const VOLUME_DA_CARTA_DOS_OUTROS = 0.6;

/** Os padrões de vibração (5.7). */
export const VIBRA = {
  suaVez: 15,
  pedido: [30, 40, 30],
  onze: [20, 80, 20],
  acerto: 12,
  ganhou: 15,
  fim: [20, 60, 40],
} as const satisfies Record<string, number | readonly number[]>;

export type Vibracao = number | readonly number[];

/** O que a tela anima, além do som (5.3). */
export type EfeitoDoRoteiro =
  /** As 12 costas saem do meio da mesa, uma por vez, começando por `primeiro` (o mão). */
  | { tipo: 'dar'; primeiro: number }
  /** A vencedora da vaza `vaza` em destaque (os parceiros empatados no topo, os dois). */
  | { tipo: 'destaque'; vaza: number; lugares: number[] }
  /** As cartas da vaza `vaza` deslizam para o lado de `para` (melou: null, só somem). */
  | { tipo: 'recolher'; vaza: number; para: number | null }
  /** As cartas de quem correu viram (giro em Y, uma depois da outra). */
  | { tipo: 'correu'; dupla: Dupla };

export interface Toque {
  /** O número do evento. */
  n: number;
  /** Quando, no relógio da sala. */
  ponto: number;
  som: NomeDoSom | null;
  vibrar: Vibracao | null;
  efeito: EfeitoDoRoteiro | null;
}

const GRITO: Readonly<Record<number, NomeDoSom>> = { 3: 'truco', 6: 'seis', 9: 'nove', 12: 'doze' };

/** O som de cada grito pelo valor pedido. */
export function somDoGrito(valor: number): NomeDoSom {
  return GRITO[valor] ?? 'truco';
}

/** Quando um toque do `ponto` toca, com o relógio da sala em `agora` (os mesmos cortes dos carimbos). */
export function momentoDoToque(ponto: number, agora: number): Momento {
  if (agora < ponto) return { tipo: 'esperar', ms: ponto - agora };
  const atraso = agora - ponto;
  if (atraso > ATRASO_MAXIMO_MS) return { tipo: 'pular' };
  return { tipo: 'agora', som: atraso <= ATRASO_COM_SOM_MS };
}

/**
 * A vaza de um evento `vaza` (0, 1, 2) na mão que está na visão, ou null se ele é de outra mão (veio
 * um `deu` depois): as vazas fechadas da mão, menos as que fecharam depois dele.
 */
function indiceDaVaza(visao: VisaoDoTruco, evento: EventoVisivel): number | null {
  const mao = visao.mao;
  if (mao === null || visao.eventos.some((e) => e.n > evento.n && e.tipo === 'deu')) return null;
  const fechadas = mao.vazas.filter((v) => v.vencedor !== null).length;
  const depois = visao.eventos.filter((e) => e.n > evento.n && e.tipo === 'vaza').length;
  const indice = fechadas - 1 - depois;
  return indice >= 0 ? indice : null;
}

/**
 * Os toques dos eventos depois do número `depoisDe`, na ordem. O `jogou` não tem toque aqui: o voo
 * e a batida são da carta na mesa (`vooDaCarta`, `batidaDaCarta`).
 */
export function roteiroDosEventos(visao: VisaoDoTruco, depoisDe: number): Toque[] {
  const novos = visao.eventos.filter((e) => e.n > depoisDe);
  const minha = visao.meuLugar === null ? null : duplaDe(visao.meuLugar);
  const comum = (e: EventoVisivel, depois = 0) => e.em + ATRASO_COMUM_MS + depois;
  const toque = (e: EventoVisivel, ponto: number, som: NomeDoSom | null, extra: Partial<Pick<Toque, 'vibrar' | 'efeito'>> = {}): Toque => ({
    n: e.n,
    ponto,
    som,
    vibrar: extra.vibrar ?? null,
    efeito: extra.efeito ?? null,
  });

  // O fim da partida engole o resto da jogada (a tela do fim toca o dele, `toqueDoFimDaPartida`).
  // Só o desta partida: na revanche (e no Começar depois de Mudar a mesa) o fim da anterior ainda
  // está entre os últimos eventos, antes do `deu` da mão nova, que tem de ser dada com som.
  const ultimoDeu = [...visao.eventos].reverse().find((e) => e.tipo === 'deu');
  const fim = novos.find((e) => e.tipo === 'fimDaPartida' && (ultimoDeu === undefined || e.n > ultimoDeu.n));
  if (fim) return [toqueDoFimDaPartida(fim)];

  const toques: Toque[] = [];
  for (const e of novos) {
    switch (e.tipo) {
      case 'deu':
        // Só a mão que está na mesa (um `deu` antigo, de mão que já foi, não dá de novo).
        if (e !== ultimoDeu || visao.mao === null) break;
        toques.push(
          toque(e, e.em, 'embaralhar'),
          toque(e, e.em + DAR_DEPOIS_MS, 'dar', { efeito: { tipo: 'dar', primeiro: visao.maoInicial } }),
          toque(e, e.em + VIRA_DEPOIS_MS, 'vira'),
        );
        break;
      case 'pediu':
        toques.push(toque(e, comum(e), somDoGrito(e.valor), { vibrar: minha !== null && minha !== duplaDe(e.lugar) ? VIBRA.pedido : null }));
        break;
      case 'respondeu':
        toques.push(
          e.resposta === 'aceito' ? toque(e, comum(e), 'aceito') : toque(e, comum(e), 'corro', { efeito: { tipo: 'correu', dupla: duplaDe(e.lugar) } }),
        );
        break;
      case 'decidiu':
        // A mão de onze: jogar é aceitar o valor ("pam!"); correr, o mesmo correr do truco.
        toques.push(e.jogar ? toque(e, comum(e), 'aceito') : toque(e, comum(e), 'corro', { efeito: { tipo: 'correu', dupla: duplaDe(e.lugar) } }));
        break;
      case 'vaza': {
        const indice = indiceDaVaza(visao, e);
        const mao = visao.mao;
        if (indice === null || mao === null) break;
        const vaza = mao.vazas[indice]!;
        const lugares = lugaresGanhando(vaza.jogadas, mao.vira);
        toques.push(toque(e, comum(e, VAZA_DEPOIS_MS), e.vencedor === 'empate' ? 'melou' : 'vaza', { efeito: { tipo: 'destaque', vaza: indice, lugares } }));
        // No meio da mão, a vaza sai da mesa (VAZA_NA_MESA_MS depois do evento) deslizando para quem levou.
        if (mao.fim === null && indice < mao.vazas.length - 1) {
          toques.push(toque(e, e.em + VAZA_NA_MESA_MS - RECOLHER_MS, null, { efeito: { tipo: 'recolher', vaza: indice, para: lugares[0] ?? null } }));
        }
        break;
      }
      case 'fimDaMao':
        // Os tentos a giz, um risco por tento; quem ganhou a mão sente no primeiro.
        if (e.vencedor === null) break;
        for (let i = 0; i < e.tentos; i++) {
          toques.push(toque(e, comum(e, GIZ_DEPOIS_MS + i * ENTRE_RISCOS_MS), 'giz', { vibrar: i === 0 && minha === e.vencedor ? VIBRA.ganhou : null }));
        }
        break;
      case 'onze':
        toques.push(toque(e, comum(e), 'maoDeOnze', { vibrar: minha === e.dupla ? VIBRA.onze : null }));
        break;
      case 'ferro':
        toques.push(toque(e, comum(e), 'maoDeFerro'));
        break;
      case 'sentou':
        toques.push(toque(e, comum(e), 'sentou'));
        break;
      default:
        // 'jogou' (o voo da carta), 'encerrada' e 'visaoDosEspectadores' (só o aviso escrito) e o
        // 'fimDaPartida' da partida de antes (a tela do fim já tocou): nenhum toque.
        break;
    }
  }
  return toques;
}

/** O fim da partida ([13]): a palma, a batucada e o acorde, no ponto comum; todos vibram. */
export function toqueDoFimDaPartida(evento: EventoVisivel): Toque {
  return { n: evento.n, ponto: evento.em + ATRASO_COMUM_MS, som: 'fimDaPartida', vibrar: VIBRA.fim, efeito: null };
}

/** "Olha quem voltou: Duda!" (do aviso de volta da sala, quando a mesa anuncia): o sininho de quem senta. */
export function toqueDaVolta(n: number, em: number): Toque {
  return { n, ponto: em + ATRASO_COMUM_MS, som: 'sentou', vibrar: null, efeito: null };
}

/**
 * A minha vez chegou (5.7 e [6]): o "toc" de madeira, a vibração curta e as costas da mão que
 * respiram uma vez. Só no meu celular e só na passagem (a primeira visão não conta: quem abre a
 * tela na própria vez já vê a linha "Sua vez").
 */
export function ficouMinhaVez(antes: VisaoDoTruco | null, agora: VisaoDoTruco): boolean {
  return antes !== null && !ehMinhaVez(antes) && ehMinhaVez(agora);
}

/** A mesa parou agora ([14]): "Esperando Duda…" com as duas notas descendo, em todos. */
export function mesaParou(antes: VisaoDoTruco | null, agora: VisaoDoTruco): boolean {
  return antes !== null && agora.fase === 'partida' && antes.esperando.length === 0 && agora.esperando.length > 0;
}

/**
 * O voo de uma carta jogada por outro (o estado chegou em `chegada`, relógio da sala): ela pousa no
 * ponto comum do `jogou` (`em + ATRASO_COMUM_MS`, a batida junto em todos os celulares, 5.1), com o
 * voo começando na hora e encurtado até `VOO_MINIMO_MS`; chegou tarde até para isso, pousa
 * `VOO_MINIMO_MS` depois de chegar. Pousou mais de 600 ms depois do ponto: voa mudo; chegou mais de
 * 3 s depois dele (quem reconectou): a carta já está lá, sem voo.
 */
export function vooDaCarta(em: number, chegada: number): { tipo: 'voar'; esperaMs: number; duracaoMs: number; som: boolean } | { tipo: 'pular' } {
  const ponto = em + ATRASO_COMUM_MS;
  if (momentoDoToque(ponto, chegada).tipo === 'pular') return { tipo: 'pular' };
  const pousa = Math.max(ponto, chegada + VOO_MINIMO_MS);
  const duracaoMs = Math.min(VOO_DA_CARTA_MS, pousa - chegada);
  return { tipo: 'voar', esperaMs: pousa - duracaoMs - chegada, duracaoMs, som: pousa - ponto <= ATRASO_COM_SOM_MS };
}

/** Os sons da carta que pousa na mesa. */
export type Batida = Extract<NomeDoSom, 'bater' | 'coberta' | 'tapa' | 'zap' | 'trombada'>;

/**
 * Como a carta bate na mesa (5.3, 5.6): comum, `bater`; coberta, chega virada, sem tapa; manilha,
 * `tapa`; o zap, `zap` (tapa + onda de ar); manilha em cima de outra manilha já na vaza, `trombada`.
 * `antes`: as jogadas da vaza que vieram antes desta.
 */
export function batidaDaCarta(carta: Carta | null, coberta: boolean, antes: readonly JogadaVisivel[], vira: Carta): Batida {
  if (coberta || carta === null) return 'coberta';
  const forca = forcaNaMao(carta, vira);
  if (forca === 4) return 'zap';
  if (forca === 0) return 'bater';
  return antes.some((j) => !j.coberta && j.carta !== null && forcaNaMao(j.carta, vira) > 0) ? 'trombada' : 'tapa';
}

/** O volume da batida: a carta comum (e a coberta) dos outros a 60%; a minha e as manilhas, inteiras. */
export function volumeDaBatida(som: Batida, minha: boolean): number {
  return minha || (som !== 'bater' && som !== 'coberta') ? 1 : VOLUME_DA_CARTA_DOS_OUTROS;
}

/** O giro final do voo (5.3: ±6°), pelo `seq` da jogada: o mesmo em todos os celulares. */
export function giroDoVoo(seq: number): number {
  return ((seq * 37) % 13) - 6;
}

/**
 * Os tentos que a lousa desenha a giz ([10], 5.2): os da última mão que fechou, no ponto do giz
 * (900 ms depois do ponto comum). Sem mão fechada com vencedor na visão, null.
 */
export function gizDaLousa(visao: VisaoDoTruco): { n: number; dupla: Dupla; tentos: number; ponto: number } | null {
  const fim = [...visao.eventos].reverse().find((e) => e.tipo === 'fimDaMao' || e.tipo === 'deu');
  if (fim?.tipo !== 'fimDaMao' || fim.vencedor === null) return null;
  return { n: fim.n, dupla: fim.vencedor, tentos: fim.tentos, ponto: fim.em + ATRASO_COMUM_MS + GIZ_DEPOIS_MS };
}
