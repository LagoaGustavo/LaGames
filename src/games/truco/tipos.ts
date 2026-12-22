/**
 * Os tipos do Truco online (design 7.4 e 7.5): o estado que a sala guarda, as ações que chegam
 * dos celulares, os eventos (para os efeitos, 5.1) e a visão que cada um recebe. A mão em si é a
 * do motor (`motor/mao.ts`); aqui ela ganha só o `fechouEm`, que é da sala (o intervalo entre
 * mãos), não do Truco.
 */
import type { Carta } from './motor/cartas';
import type { Especial, FimDaMao, Mao, Pedido, Resposta } from './motor/mao';
import type { Dupla } from './motor/placar';
import type { VencedorDaVaza } from './motor/vaza';

/** Versão do formato do estado. */
export const VERSAO = 1;

/** A próxima mão é dada sozinha, este tempo depois de a anterior fechar (decisão 13: o único `prazo`). */
export const INTERVALO_ENTRE_MAOS_MS = 3_000;

/**
 * Quem sai só conta como fora depois disto (decisão 19): a tela bloqueada por um instante não
 * para a mesa, não deixa ninguém sentar no lugar e não troca o anfitrião.
 */
export const TOLERANCIA_DE_SAIDA_MS = 15_000;

/** Depois de "Continuar jogando", quem pediu o lugar espera isto para pedir de novo ([14]). */
export const ESPERA_PARA_PEDIR_DE_NOVO_MS = 30_000;

/**
 * A recusa de uma ação que leva um `seq` que já não é o da mesa (o toque que chegou depois de a mesa
 * mudar). O celular sabe quando ela é só o reenvio de uma ação que já valeu (consultas.ts).
 */
export const RECUSA_DA_MESA_MUDOU = 'A mesa mudou.';

/** Quem teve um lugar nesta mão pedindo ou sentando em outro, com a visão de quem assiste desligada. */
export const RECUSA_DE_OUTRO_LUGAR = 'Espere a próxima mão para sentar em outro lugar.';

/** Quantos eventos o estado guarda (os últimos), para os efeitos (5.1). */
export const EVENTOS_GUARDADOS = 16;

/**
 * Quantos eventos cada visão leva (os últimos): a mensagem de estado fica em até 2 KB (design 7.9).
 * Com os 16 chegava a ~2,7 KB; com 8 (a sugestão do design), ainda 2.093 B no pior caso medido com o
 * relógio de verdade (o `em` de 13 dígitos). Uma jogada gera no máximo 4 eventos e o ACEITO! precisa
 * do pedido de antes: 6 bastam. No fim da partida, o `fimDaPartida` vai sempre junto (o título e a
 * lousa do fim dependem dele).
 */
export const EVENTOS_NA_VISAO = 6;

/** A visão inteira (o JSON) não passa disto (design 7.9). */
export const TAMANHO_MAXIMO_DA_VISAO = 2_048;

export type Fase = 'mesa' | 'partida' | 'fim';

/** A mão do motor, mais a hora (relógio da sala) em que fechou: daí sai o `prazo` da próxima. */
export interface MaoDaMesa extends Mao {
  fechouEm: number | null;
}

/** "Quero o seu lugar" de um espectador a quem está sentado ([14]). */
export interface PedidoDeLugar {
  quem: string;
  lugar: number;
  /** Quando o dono respondeu "Continuar jogando"; null enquanto não respondeu. */
  recusadoEm: number | null;
}

/** O que aconteceu, para os efeitos e os carimbos. A carta coberta fica guardada aqui, mas a visão a esconde. */
export type DadosDoEvento =
  | { tipo: 'deu' }
  | { tipo: 'jogou'; lugar: number; carta: Carta; coberta: boolean }
  | { tipo: 'pediu'; lugar: number; valor: number }
  | { tipo: 'respondeu'; lugar: number; resposta: 'aceito' | 'corro' }
  | { tipo: 'vaza'; vencedor: VencedorDaVaza }
  | { tipo: 'fimDaMao'; vencedor: Dupla | null; tentos: number }
  | { tipo: 'onze'; dupla: Dupla }
  | { tipo: 'decidiu'; lugar: number; jogar: boolean }
  | { tipo: 'ferro' }
  /**
   * `volta`: quem senta é quem sentava ali antes de `saiu` (devolveram o lugar, ou o de quem
   * sentou no lugar dela também saiu): o carimbo é "Olha quem voltou: Duda!" ([14]). Salas
   * gravadas antes da etapa 9 não têm o campo.
   */
  | { tipo: 'sentou'; lugar: number; quem: string; saiu: string | null; volta?: boolean }
  /**
   * `jogaram`: por lugar, quem estava sentado quando a partida acabou. O fim ([13]) mostra os nomes
   * de quem jogou mesmo depois de alguém dar o lugar (quem recarrega a tela, ou chega, também).
   */
  | { tipo: 'fimDaPartida'; vencedor: Dupla; jogaram: (string | null)[] }
  | { tipo: 'encerrada' }
  | { tipo: 'visaoDosEspectadores'; ver: boolean };

/**
 * `n`: número do evento, de 1 em 1 desde a criação da sala (a tela sabe quais são novos);
 * `seq`: o `seq` do estado logo depois do evento; `em`: relógio da sala.
 */
export type Evento = { n: number; seq: number; em: number } & DadosDoEvento;

export interface EstadoDoTruco {
  versao: typeof VERSAO;
  fase: Fase;
  /** 4 lugares, com o id do jogador da sala; dupla = lugar % 2 (0 azul, 1 laranja). */
  lugares: (string | null)[];
  /**
   * Por lugar, quem o deixou por último. Na mesa de arrumar e no fim, quem o deixou vazio
   * (levantar, ou o anfitrião tirou): o `sentou` da fila na revanche diz "Edu entrou no lugar de
   * Duda" ([13]). Na partida, quem perdeu o lugar ao sair da sala (alguém sentou no lugar dele), até
   * voltar para ele: "Edu está no seu lugar.", "quer o lugar de volta" e "Olha quem voltou" ([14]).
   * Quem dá o lugar não o perdeu. Zera a cada partida. Sai na visão só o da partida (`sentavaAntes`).
   */
  deixaram: (string | null)[];
  /**
   * Por lugar, quem sentou nele desde o último `deu` (quem recebeu as cartas e quem entrou depois,
   * sentando no lugar de quem caiu ou recebendo o lugar). Quem teve um lugar viu as cartas dele (na
   * onze, também as do parceiro): com a visão de quem assiste desligada, não senta em outro lugar na
   * mesma mão (revisão final). Não sai na visão. Sala gravada sem ele: ninguém sentou.
   */
  sentaramNaMao: string[][];
  /** "De próximo", em ordem. */
  fila: string[];
  /** Tentos por dupla. */
  placar: [number, number];
  numeroDaMao: number;
  /** O lugar do "mão" da mão atual. */
  maoInicial: number;
  mao: MaoDaMesa | null;
  pedidoDeLugar: PedidoDeLugar | null;
  /** Quem assiste recebe as 4 mãos (decisão 10b): ligado por padrão; só o anfitrião troca. */
  espectadoresVeemMaos: boolean;
  /** Sobe só com o que muda a mão ou a fase; as jogadas trazem o `seq` que viram (design 7.4). */
  seq: number;
  /** Os últimos `EVENTOS_GUARDADOS`. */
  eventos: Evento[];
  /** Pedidos aceitos na partida (o resumo de [13], "3 truco aceitos"). */
  trucosAceitos: number;
}

export type AcaoDoTruco =
  | { tipo: 'sentar'; lugar: number }
  | { tipo: 'levantar' }
  | { tipo: 'mover'; jogador: string; lugar: number | null }
  | { tipo: 'sortearDuplas' }
  | { tipo: 'entrarNaFila' }
  | { tipo: 'sairDaFila' }
  | { tipo: 'comecar' }
  | { tipo: 'jogar'; indice: number; coberta: boolean; seq: number }
  | { tipo: 'pedir'; seq: number }
  | { tipo: 'responder'; resposta: Resposta; seq: number }
  | { tipo: 'decidirOnze'; jogar: boolean; seq: number }
  | { tipo: 'pedirLugar'; lugar: number }
  | { tipo: 'cederLugar' }
  | { tipo: 'manterLugar' }
  | { tipo: 'revanche' }
  | { tipo: 'mudarMesa' }
  | { tipo: 'encerrar' }
  | { tipo: 'verMaosEspectadores'; ver: boolean }
  /** Só a sala, quando chega o `prazo` (o intervalo entre mãos). */
  | { tipo: 'prazo' };

/* ------------------------------------------------------------------ Visão */

/** Um evento como sai na visão: o `jogou` coberto leva `carta: null` para quem não pode vê-la. */
export type EventoVisivel = Exclude<Evento, { tipo: 'jogou' }> | ({ n: number; seq: number; em: number } & JogadaVisivel & { tipo: 'jogou' });

export interface JogadaVisivel {
  lugar: number;
  /** null: coberta, e quem olha não pode ver a face. */
  carta: Carta | null;
  coberta: boolean;
}

/** A dupla de cada lugar não vai na visão: é `duplaDe(lugar)` (lugar % 2), 40 bytes a menos (7.9). */
export interface LugarVisivel {
  id: string | null;
  /** O dono está fora da sala há `TOLERANCIA_DE_SAIDA_MS` ou mais. */
  ausente: boolean;
}

export interface VazaVisivel {
  abriu: number;
  jogadas: JogadaVisivel[];
  vencedor: VencedorDaVaza | null;
}

export interface MaoVisivel {
  vira: Carta;
  vez: number;
  /** O que a mão vale: na decisão da mão de onze já mostra 3 (o motor só passa a 3 quando decidem jogar). */
  valor: number;
  pedido: Pedido | null;
  podeAumentar: Dupla | null;
  especial: Especial;
  decisaoOnze: Dupla | null;
  fim: FimDaMao | null;
  fechouEm: number | null;
  vazas: VazaVisivel[];
  /**
   * As minhas 3 posições (null = já jogada), só para quem está sentado. Mão de ferro: as cartas
   * não vêm, só as posições ainda na mão (`viradas`), para escolher uma sem saber qual é.
   */
  minhas: (Carta | null)[] | { viradas: number[] } | null;
  /** A mão do parceiro: só na decisão da mão de onze, só para a dupla que decide. */
  parceiro: (Carta | null)[] | null;
  /** As 4 mãos: SÓ para quem não tem lugar, com `espectadoresVeemMaos` e fora da mão de ferro. */
  maos: (Carta | null)[][] | null;
  /** Quantas cartas cada lugar ainda tem. */
  restantes: number[];
}

export interface VisaoDoTruco {
  eu: string;
  meuLugar: number | null;
  anfitriao: string | null;
  fase: Fase;
  placar: [number, number];
  numeroDaMao: number;
  maoInicial: number;
  seq: number;
  fila: string[];
  lugares: LugarVisivel[];
  mao: MaoVisivel | null;
  /** Quem está na sala (e não fora) sem lugar: o selo "👀 N assistindo" e os nomes. */
  assistindo: string[];
  espectadoresVeemMaos: boolean;
  /** Na partida, os lugares com o dono fora há `TOLERANCIA_DE_SAIDA_MS` ou mais: a mesa para. */
  esperando: number[];
  /** Para quem assiste: os lugares em que pode sentar agora (vazio na mesa de arrumar; o de quem está fora na partida). */
  podeSentar: number[];
  /** O 1º de próximo presente: destaque no lugar vago e no "Sentar no lugar". */
  primeiroDaFila: string | null;
  /** Quem está na fila mas fora da sala (aparece apagado, é pulado). */
  filaFora: string[];
  pedidoDeLugar: PedidoDeLugar | null;
  /**
   * Na partida, por lugar, quem perdeu o lugar ao sair da sala (alguém sentou no lugar dele), até
   * voltar para ele; fora da partida, tudo null. Daí saem o "Edu está no seu lugar." de quem
   * voltou, o "quer o lugar de volta" e o "Olha quem voltou" ([14]).
   */
  sentavaAntes: (string | null)[];
  eventos: EventoVisivel[];
  trucosAceitos: number;
}
