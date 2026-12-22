/**
 * As preferências do Truco neste aparelho (design [18], 2.3, 2.6, 5.6 e 5.7; plano da Fase 5, etapa
 * 11): só o que importa no meio do jogo, cada uma só no próprio celular, salva no aparelho.
 *
 * - **Mesa:** feltro verde (padrão) ou madeira; o verso das cartas e a lousa acompanham (2.3).
 * - **Som:** ligado (padrão), sem arremessos (os efeitos dos arremessos continuam, mudos) ou
 *   desligado. A vibração segue o Som: desligado tira toda vibração; "sem arremessos" tira também
 *   a do arremesso que acerta você (5.7).
 * - **Manilhas:** o estilo do "PA!" ao abrir a mão, Naipe vivo (padrão) ou Carta rara (2.6); vale
 *   também para o estado parado da carta na mesa, na mão do parceiro e para quem assiste.
 * - **Mostrar a mão sem segurar** (Acessibilidade, etapa 12): a mão à vista (tocar levanta, tocar de
 *   novo joga, maoSemSegurar.ts), os gritos com um toque e confirmação e, para quem assiste, as mãos
 *   sem segurar.
 *
 * As dicas de primeira vez ficam em primeiraVez.ts. O armazenamento chega como parâmetro (o
 * `localStorage` na tela, um falso nos testes em Node); sem ele, as escolhas valem até fechar o app.
 * Outra aba do mesmo aparelho não muda esta (cada celular é um celular): vale o que esta aba leu ao
 * abrir e o que ela mesma mudou.
 */
import { ESTILOS_DAS_MANILHAS, ESTILO_PADRAO, type EstiloDasManilhas } from './manilhas/roteiro';
import type { Armazenamento } from './primeiraVez';

export const CHAVE_DAS_PREFERENCIAS = 'lagames:truco:preferencias';

export type EstiloDeMesa = 'feltro' | 'madeira';
export type ModoDoSom = 'ligado' | 'semArremessos' | 'desligado';

export const ESTILOS_DE_MESA: readonly EstiloDeMesa[] = ['feltro', 'madeira'];
export const MODOS_DO_SOM: readonly ModoDoSom[] = ['ligado', 'semArremessos', 'desligado'];

export interface Preferencias {
  mesa: EstiloDeMesa;
  som: ModoDoSom;
  manilhas: EstiloDasManilhas;
  /** Acessibilidade ([18]): a mão à vista e os gritos com um toque e confirmação. */
  maoSemSegurar: boolean;
}

export const PREFERENCIAS_PADRAO: Preferencias = { mesa: 'feltro', som: 'ligado', manilhas: ESTILO_PADRAO, maoSemSegurar: false };

/** Lê o texto guardado, campo a campo: o que faltar, vier estragado ou não existir mais volta ao padrão. */
export function interpretarPreferencias(texto: string | null): Preferencias {
  let lido: unknown;
  try {
    lido = JSON.parse(texto ?? 'null');
  } catch {
    return PREFERENCIAS_PADRAO;
  }
  if (typeof lido !== 'object' || lido === null || Array.isArray(lido)) return PREFERENCIAS_PADRAO;
  const g = lido as Record<string, unknown>;
  const escolha = <T>(valor: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(valor as T) ? (valor as T) : padrao);
  return {
    mesa: escolha(g.mesa, ESTILOS_DE_MESA, PREFERENCIAS_PADRAO.mesa),
    som: escolha(g.som, MODOS_DO_SOM, PREFERENCIAS_PADRAO.som),
    manilhas: escolha(g.manilhas, ESTILOS_DAS_MANILHAS, PREFERENCIAS_PADRAO.manilhas),
    maoSemSegurar: typeof g.maoSemSegurar === 'boolean' ? g.maoSemSegurar : PREFERENCIAS_PADRAO.maoSemSegurar,
  };
}

/** Os sons e a vibração dos arremessos e das carinhas: só com o Som ligado de todo ([16], [18]). */
export function somDosArremessos(p: Preferencias): boolean {
  return p.som === 'ligado';
}

/** A vibração (a da vez, a do truco, a do PA das manilhas…): segue o Som; desligado, nenhuma (5.7). */
export function vibracaoLigada(p: Preferencias): boolean {
  return p.som !== 'desligado';
}

/**
 * O ícone de som da roda dos arremessos ([16]): o mesmo "Sem arremessos" da Config. Com o som dos
 * arremessos tocando, passa a "Sem arremessos"; sem ele (sem arremessos, ou o Som desligado de todo),
 * ligar o som dos arremessos liga o Som.
 */
export function alternarSomDosArremessos(som: ModoDoSom): ModoDoSom {
  return som === 'ligado' ? 'semArremessos' : 'ligado';
}

/** As preferências deste aparelho: a escolha vale na hora e fica guardada; quem ouve fica sabendo. */
export interface LojaDePreferencias {
  /** As de agora (o mesmo objeto enquanto nada muda: serve ao `useSyncExternalStore`). */
  ler(): Preferencias;
  /** Muda uma ou mais; devolve as novas. Mudar para o que já era não avisa ninguém. */
  mudar(parcial: Partial<Preferencias>): Preferencias;
  /** Ouve as mudanças; devolve a função que para de ouvir. */
  ouvir(ouvinte: () => void): () => void;
}

export function criarPreferencias(armazenamento: Armazenamento | null): LojaDePreferencias {
  let guardado = armazenamento;
  let atual: Preferencias;
  try {
    atual = interpretarPreferencias(guardado?.getItem(CHAVE_DAS_PREFERENCIAS) ?? null);
  } catch {
    atual = PREFERENCIAS_PADRAO; // sem acesso ao armazenamento: vale o padrão até fechar
  }
  const ouvintes = new Set<() => void>();
  return {
    ler: () => atual,
    mudar(parcial) {
      const nova = interpretarPreferencias(JSON.stringify({ ...atual, ...parcial }));
      if (JSON.stringify(nova) === JSON.stringify(atual)) return atual;
      atual = nova;
      try {
        guardado?.setItem(CHAVE_DAS_PREFERENCIAS, JSON.stringify(nova));
      } catch {
        guardado = null; // cheio ou bloqueado: daqui em diante, só aqui (vale até fechar)
      }
      ouvintes.forEach((ouvinte) => ouvinte());
      return atual;
    },
    ouvir(ouvinte) {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
  };
}
