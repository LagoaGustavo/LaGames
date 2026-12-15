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

/** Como um jogo pode ser jogado (ver docs/PLANO.md, seção 2). */
export type Modo = 'um-aparelho' | 'varios-aparelhos';

export const MODOS: Record<Modo, { nome: string; emoji: string }> = {
  'um-aparelho': { nome: 'Um celular', emoji: '📱' },
  'varios-aparelhos': { nome: 'Vários celulares', emoji: '📲' },
};

/** Ordem fixa de exibição dos modos. */
export const TODOS_OS_MODOS = Object.keys(MODOS) as Modo[];

/**
 * Serviços que o LaGames oferece ao jogo enquanto ele está na tela.
 * Cresce a cada fase (salvar partida, sala online...).
 */
export interface Kit {
  /** Em qual modo o grupo escolheu jogar. */
  modo: Modo;
  /** Fecha o jogo e volta para o catálogo. */
  sair: () => void;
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
  /** Uma frase sobre o jogo. */
  descricao: string;
  /** Sem `max`, não há limite de jogadores. */
  jogadores: { min: number; max?: number };
  /** Modos suportados, com uma frase de como fica o jogo em cada um. */
  modos: Partial<Record<Modo, string>>;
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
