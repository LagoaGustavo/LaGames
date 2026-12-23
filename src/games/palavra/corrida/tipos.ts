/**
 * A corrida em sala (docs/jogos/palavra-design.md, seção 7; docs/fase-6-palavra.md, seção 3): os
 * números, o estado que só o servidor vê e a visão que cada celular recebe.
 *
 * Palavras e palpites do estado são CHAVES (sem acento e com ç = c); na visão, saem com a grafia certa.
 */
import type { Dica } from '../motor/dicas';

/* ------------------------------------------------------------------ Os números */

/** Do "Começar" até a largada: "Preparar…", 3, 2, 1. */
export const LARGADA_MS = 4_000;
/** O relógio de cada celular pode estar um pouco adiantado: o palpite dado no zero dele vale. */
export const FOLGA_NA_LARGADA_MS = 300;
/** Tanto tempo sem ninguém dar um palpite que valha, e a sala encerra: ninguém fica preso nela. */
export const PARADA_MS = 10 * 60_000;
/** Quantas pessoas uma corrida pede. */
export const MINIMO_DE_PESSOAS = 2;

/** A sequência nasce com a meta e mais 20. Quando alguém chega a 10 do fim dela, o servidor acrescenta outras 20. */
export const PALAVRAS_A_MAIS = 20;
export const PERTO_DO_FIM = 10;

/* ------------------------------------------------------------------ O estado (só no servidor) */

/** Como uma palavra acabou para alguém. */
export type Como = 'certa' | 'errada' | 'pulada';

export interface Fechada {
  como: Como;
  em: number;
  /** Quantos palpites levou. */
  palpites: number;
}

export interface Corredor {
  entrouEm: number;
  /** A posição da palavra da vez na sequência. */
  palavra: number;
  /** Os palpites da palavra da vez. */
  palpites: readonly string[];
  /** A última que fechou: a tela mostra o último lance dela. */
  anterior: { palavra: number; palpites: readonly string[] } | null;
  fechadas: readonly Fechada[];
}

/**
 * Como a corrida acabou. meta: alguém acertou todas, e só essa pessoa. encerrada: quem comanda encerrou.
 * parada: ninguém deu palpite por 10 minutos.
 */
export interface Fim {
  em: number;
  como: 'meta' | 'encerrada' | 'parada';
}

export interface Corrida {
  /** Sobe a cada corrida da sala: o palpite de uma não entra na outra. */
  numero: number;
  /** Quantas palavras acertar para ganhar. */
  meta: number;
  /** Relógio do servidor, como todos os outros. */
  comecaEm: number;
  /** O último palpite que valeu, de qualquer pessoa; antes do primeiro, a largada. */
  ultimoPalpiteEm: number;
  /** null: ainda está valendo. */
  acabou: Fim | null;
  /** NUNCA sai na visão. */
  sequencia: readonly string[];
  pessoas: Readonly<Record<string, Corredor>>;
}

export interface EstadoDaCorrida {
  v: 1;
  fase: 'preparar' | 'corrida' | 'fim';
  /** A meta da próxima: a revanche mantém a escolha. */
  meta: number;
  /** Quem escolheu só assistir. Vale até a pessoa mudar. */
  soAssistem: readonly string[];
  /** A de agora ou, fora da fase `corrida`, a última: o número continua dela. */
  corrida: Corrida | null;
  /** As palavras já reveladas nesta sala, da mais antiga à mais nova. */
  usadas: readonly string[];
}

/* ------------------------------------------------------------------ As ações */

export type AcaoDaCorrida =
  // De quem comanda.
  | { tipo: 'meta'; palavras: number }
  | { tipo: 'comecar' }
  | { tipo: 'preparar' }
  | { tipo: 'encerrar' }
  // De cada um.
  | { tipo: 'assistir'; sim: boolean }
  | { tipo: 'correr' }
  | { tipo: 'palpite'; corrida: number; palavra: number; tentativa: number; letras: string }
  | { tipo: 'pular'; corrida: number; palavra: number }
  // Só a sala.
  | { tipo: 'prazo' };

/* ------------------------------------------------------------------ A visão (o que chega ao celular) */

/** Um palpite respondido, já com a grafia certa: "lápis". */
export interface LanceVisivel {
  grafia: string;
  dicas: readonly Dica[];
}

/** Das outras pessoas, só isto: nem dica, nem em que palavra estão, nem se pularam. */
export interface LinhaDoPlacar {
  id: string;
  certas: number;
  /** 1, 2, 3…; empatados dividem o mesmo. */
  lugar: number;
}

/** O que é meu na corrida. */
export interface MinhaCorrida {
  palavra: number;
  lances: readonly LanceVisivel[];
  anterior: { palavra: number; como: Como; lances: readonly LanceVisivel[] } | null;
}

/** Uma palavra da corrida, depois do fim: quem acertou e em quantas. */
export interface PalavraRevelada {
  grafia: string;
  quem: readonly { id: string; palpites: number }[];
}

/** Só na fase `fim`. */
export interface Resultado {
  /** Quem entrou com a corrida andando: quanto depois da largada (ms). */
  atrasos: Readonly<Record<string, number>>;
  /** Na ordem da sequência, até a mais longe que alguém chegou. */
  palavras: readonly PalavraRevelada[];
}

export interface VisaoDaCorrida {
  fase: EstadoDaCorrida['fase'];
  meta: number;
  soAssistem: readonly string[];
  /** Quem comanda: a primeira pessoa conectada. */
  comanda: string | null;
  corrida: null | {
    numero: number;
    meta: number;
    comecaEm: number;
    acabou: Fim | null;
    placar: readonly LinhaDoPlacar[];
    /** null: não estou nesta corrida. */
    minha: MinhaCorrida | null;
    resultado: Resultado | null;
  };
}
