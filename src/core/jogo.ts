/**
 * O contrato entre o LaGames e um jogo.
 *
 * Todo jogo é uma pasta em src/games/<id>/ com:
 *  - manifest.ts: o cartão de identidade (leve; o catálogo lê todos);
 *  - o código do jogo, baixado só quando alguém abre o jogo (`carregar`).
 *
 * O contrato não depende de nenhuma biblioteca de interface: o LaGames entrega
 * ao jogo um espaço na tela e um kit de serviços, e o jogo desenha ali como
 * quiser (ver docs/PLANO.md, seção 3.6). Para jogos em React, use `comReact`
 * de ./react.tsx.
 */

import type { SaveDoJogo } from './saves';
import type { Jogador, MotivoDoFechamento } from './sala/contrato';

/** Como um jogo pode ser jogado (ver docs/PLANO.md, seção 2). */
export type Modo = 'um-aparelho' | 'varios-aparelhos';

export const MODOS: Record<Modo, { nome: string; curto: string; emoji: string }> = {
  'um-aparelho': { nome: 'Um celular', curto: 'Um', emoji: '📱' },
  'varios-aparelhos': { nome: 'Vários celulares', curto: 'Vários', emoji: '📲' },
};

/** Ordem fixa de exibição dos modos. */
export const TODOS_OS_MODOS = Object.keys(MODOS) as Modo[];

/**
 * Serviços que o LaGames oferece ao jogo enquanto ele está na tela.
 * Cresce a cada fase (salvar partida na Fase 2...).
 */
export interface Kit {
  /** Em qual modo o grupo escolheu jogar. */
  modo: Modo;
  /** Fecha o jogo e volta para o catálogo. Numa sala, também sai dela neste aparelho. */
  sair: () => void;
  /**
   * Faz o "voltar" do celular chamar `aoVoltar` (ex.: abrir a pausa) em vez de
   * sair do jogo. Devolve a função que desliga. Use na partida e nas telas do jogo que têm
   * para onde voltar (não na abertura: lá o "voltar" sai do jogo). Chamar de novo só troca a função.
   */
  aoVoltar: (aoVoltar: () => void) => () => void;
  /**
   * Troca a cor da barra de status do celular (ex.: `'#f3eee2'` num tema claro). Devolve a
   * função que põe de volta a cor do LaGames; ao fechar o jogo ela volta sozinha.
   */
  corDaBarra: (cor: string) => () => void;
  /** A partida salva deste jogo. Só existe no modo um aparelho. */
  save?: SaveDoJogo;
  /** A sala online, já conectada. Só existe no modo vários aparelhos. */
  sala?: Sala;
}

/* ------------------------------------------------------------------ Sala online */

export type StatusDaSala = 'conectando' | 'conectado' | 'reconectando' | 'encerrada';

/** O que o jogo enxerga da sala num instante. Imutável: cada mudança gera um objeto novo. */
export interface EstadoDaSala<Visao = unknown> {
  status: StatusDaSala;
  /** Meu id de jogador (`null` até entrar). */
  eu: string | null;
  /** Id do jogo da sala (`null` até o primeiro estado). */
  jogo: string | null;
  jogadores: readonly Jogador[];
  /** O que as regras me deixam ver (`null` até o primeiro estado). */
  visao: Visao | null;
  /** Por que a sala acabou para este aparelho, quando `status` é 'encerrada'. */
  fim: { motivo: MotivoDoFechamento; mensagem: string } | null;
  /** Última ação recusada (ou enviada sem conexão), para o jogo mostrar. `em` muda a cada aviso. */
  aviso: { mensagem: string; em: number } | null;
  /**
   * Quanto somar ao `Date.now()` deste aparelho para chegar ao relógio do servidor
   * (ms; 0 até o primeiro estado). Cronômetros: `Date.now() + ajusteDoRelogio`.
   */
  ajusteDoRelogio: number;
}

/**
 * Uma mensagem efêmera que chegou da sala (um arremesso, um emoji, um aviso da própria
 * sala). Não fica em `atual`: quem reconecta não recebe as de antes.
 */
export interface Efemero {
  /** Id de quem mandou, ou `'sala'` (`AUTOR_DA_SALA`) quando é a própria sala. */
  de: string;
  /** Relógio do servidor (ms) quando a sala repassou; `Date.now() + ajusteDoRelogio` é o "agora" dele. */
  em: number;
  /** O que as regras do jogo aceitaram (`RegrasOnline.lerEfemero`). */
  dados: unknown;
}

/** A sala online, entregue ao jogo em `kit.sala` (docs/fase-1-salas.md, seção 5). */
export interface Sala<Visao = unknown> {
  readonly codigo: string;
  /** Estado atual; para jogos em React, use `useSala` de ./react.tsx. */
  readonly atual: EstadoDaSala<Visao>;
  /** Manda uma ação. Sem conexão, ela é descartada e vira um `aviso`. */
  enviar(acao: unknown): void;
  /** Avisa a cada mudança em `atual`. Devolve a função que cancela. */
  assinar(aoMudar: () => void): () => void;
  /**
   * Manda uma mensagem efêmera (só jogos com `lerEfemero`): a sala repassa a todos,
   * sem mudar o estado. Sem conexão, é descartada em silêncio (não vira `aviso`).
   */
  enviarEfemero(dados: unknown): void;
  /** Avisa a cada mensagem efêmera que chega (as minhas também). Devolve a função que cancela. */
  aoEfemero(ouvinte: (efemero: Efemero) => void): () => void;
  /**
   * Confere a conexão na hora (um ping com prazo curto, como ao voltar para o app): para o jogo que
   * mandou uma ação e não teve resposta. Uma conexão calada (Wi-Fi → 4G) cai em segundos, não no
   * próximo ping. Sem conexão aberta, não faz nada (a reconexão já está andando).
   */
  conferirConexao(): void;
}

/** Desfaz tudo o que `montar` criou (eventos, timers, elementos). */
export type Desmontar = () => void;

/** O código de um jogo, entregue por `carregar`. */
export interface ModuloDoJogo {
  /**
   * Desenha o jogo dentro de `espaco`. O espaço ocupa a tela toda, já sem as
   * áreas do notch e da barra de gestos: o jogo não precisa tratar isso.
   */
  montar: (espaco: HTMLElement, kit: Kit) => Desmontar;
}

/** O cartão de identidade de um jogo. */
export interface Manifesto {
  /** Igual ao nome da pasta em src/games/. Usado na URL. */
  id: string;
  nome: string;
  emoji: string;
  /**
   * O ícone do jogo (endereço de um SVG quadrado: `import icone from './logo-simbolo.svg'`).
   * Aparece no card do catálogo, no "Continuar partida" e na apresentação; sem ele, o emoji.
   */
  icone?: string;
  /** Uma frase sobre o jogo. */
  descricao: string;
  /** Sem `max`, não há limite de jogadores. */
  jogadores: { min: number; max?: number };
  /** Modos suportados, com uma frase de como fica o jogo em cada um. */
  modos: Partial<Record<Modo, string>>;
  /** Modos anunciados mas ainda não prontos: aparecem como "em breve". */
  emBreve?: Modo[];
  /**
   * Baixa o código do jogo: sempre `() => import('./jogo')`, onde ./jogo
   * exporta um ModuloDoJogo como `default`. Assim o código do jogo vira um
   * arquivo separado, baixado só quando alguém abre o jogo.
   * Sem `carregar`, o jogo aparece como "Em breve".
   */
  carregar?: () => Promise<{ default: ModuloDoJogo }>;
}

/** Só ajuda o editor a checar o manifest. Não faz nada em tempo de execução. */
export function definirJogo(manifesto: Manifesto): Manifesto {
  return manifesto;
}

export function modosDoJogo(jogo: Manifesto): Modo[] {
  return TODOS_OS_MODOS.filter((modo) => jogo.modos[modo] !== undefined);
}

export function textoJogadores({ min, max }: Manifesto['jogadores']): string {
  if (max === undefined) return `${min}+ jogadores`;
  if (min === max) return min === 1 ? '1 jogador' : `${min} jogadores`;
  return `${min} a ${max} jogadores`;
}
