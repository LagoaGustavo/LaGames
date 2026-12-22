/**
 * O que toda tela do Truco recebe (jogo.tsx monta): a visão, quem está na sala, o código, como
 * mandar uma ação (e um arremesso), o relógio da sala, a última recusa, as preferências deste
 * celular e os serviços da mesa (menu, regras, Config, avisos). E o "voltar" do celular (4.20):
 * cada coisa aberta (balão, seleção do anfitrião, menu, regras) se registra com
 * `useFechaNoVoltar`; o "voltar" fecha a última aberta e, sem nada aberto, abre o menu [17].
 * Na etapa 12: o Como jogar ([4]), o Sair da sala ([19]) e o foco que não se perde quando o que
 * estava focado some (`useFocoQueNaoSePerde`).
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import type { Efemero, StatusDaSala } from '../../core/jogo';
import type { Jogador } from '../../core/sala/contrato';
import type { Volta } from './anuncios';
import type { MensagemDaZoeira } from './arremessos';
import type { Preferencias } from './preferencias';
import type { AcaoDoTruco, VisaoDoTruco } from './tipos';

/** Um aviso de volta da sala ("Olha quem voltou"), com o número do anúncio que este celular deu a ele (negativo: não é de evento). */
export type VoltaNaMesa = Volta & { n: number };

export interface ContextoDoTruco {
  visao: VisaoDoTruco;
  /** Quem está na sala, com a presença ●/○ (os nomes vêm daqui). */
  jogadores: readonly Jogador[];
  codigo: string;
  /** Manda a ação à sala; a recusa volta como aviso. */
  enviar: (acao: AcaoDoTruco) => void;
  abrirMenu: () => void;
  abrirRegras: () => void;
  /** A Config ([18]): a folha com a mesa, o som, as manilhas e a mão sem segurar deste celular. */
  abrirConfig: () => void;
  /** O Como jogar ([4]): os 4 cartões, por cima do que estiver na tela. */
  abrirComoJogar: () => void;
  /**
   * Sai da sala ([19]): manda `antes` (o `levantar`, o `sairDaFila`), como tentativa, e volta ao
   * catálogo (o "Voltar para a sala" fica lá).
   */
  sair: (antes: AcaoDoTruco | null) => void;
  /** As preferências deste celular (preferencias.ts): valem na hora e ficam guardadas no aparelho. */
  preferencias: Preferencias;
  mudarPreferencias: (parcial: Partial<Preferencias>) => void;
  copiarCodigo: () => void;
  /** Um aviso curto por cima da mesa (some sozinho). */
  avisar: (mensagem: string) => void;
  /**
   * Registra algo aberto; devolve a função que tira o registro. Use `useFechaNoVoltar`. `porBaixo`:
   * fica embaixo de tudo o que já está aberto (o "voltar" fecha os outros antes).
   */
  registrarAberto: (fechar: () => void, porBaixo?: boolean) => () => void;
  /** Celular pequeno (320 px): nomes de 6 letras, lousa só com forma e número, selo curto ([6]). */
  telaPequena: boolean;
  /** A última recusa da sala (ou "sem conexão"): a jogada otimista volta para a mão. */
  aviso: { mensagem: string; em: number } | null;
  /** Somar ao `Date.now()` para ter o relógio da sala (o `em` dos eventos). */
  ajusteDoRelogio: number;
  /**
   * A conexão com a sala: fora de `'conectado'` (`semConexao` de consultas.ts), a faixa "Sem
   * conexão. Tentando voltar…", a mão travada e os botões de jogo desligados ([14]).
   */
  status: StatusDaSala;
  /** Os últimos avisos de volta da sala (efêmeros: quem recarrega não recebe os de antes). */
  voltas: readonly VoltaNaMesa[];
  /**
   * Manda um arremesso ou uma carinha pelo canal efêmero da sala ([16]): a sala repassa a todos (a
   * mim também), sem mudar o estado. Sem conexão, some; a recusa não vira aviso.
   */
  enviarZoeira: (mensagem: MensagemDaZoeira) => void;
  /** Ouve o canal efêmero da sala (os arremessos e as carinhas de todos). Devolve a função que cancela. */
  ouvirZoeira: (ouvinte: (efemero: Efemero) => void) => () => void;
}

export const Contexto = createContext<ContextoDoTruco | null>(null);

/**
 * O registro do "voltar" (`registrarAberto`) num contexto à parte, que nunca muda: quem só registra
 * (a mão, memo) não redesenha a cada mensagem da sala, como redesenharia lendo `useTruco()`.
 */
export const ContextoDoVoltar = createContext<ContextoDoTruco['registrarAberto'] | null>(null);

export function useTruco(): ContextoDoTruco {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useTruco fora do Truco');
  return contexto;
}

/**
 * Enquanto `aberto`, o "voltar" do celular chama `fechar` (antes de abrir o menu). `porBaixo`: o que
 * aparece sozinho, sem a pessoa abrir (o balão do pedido de lugar), fica embaixo do que ela já tinha
 * aberto: o "voltar" fecha primeiro o menu, as Regras ou o balão que ela abriu.
 */
export function useFechaNoVoltar(aberto: boolean, fechar: () => void, porBaixo = false): void {
  const registrarAberto = useContext(ContextoDoVoltar);
  if (!registrarAberto) throw new Error('useFechaNoVoltar fora do Truco');
  const atual = useRef(fechar);
  useLayoutEffect(() => {
    atual.current = fechar;
  });
  useEffect(() => {
    if (!aberto) return;
    return registrarAberto(() => atual.current(), porBaixo);
  }, [aberto, registrarAberto, porBaixo]);
}

/**
 * Para folhas e janelas (menu, Regras): ao fechar, o foco volta para onde estava ao abrir (o ⋮, o
 * item do menu), em vez de cair no começo da página. Chamar antes do efeito que põe o foco dentro.
 * De layout: o foco volta antes de a folha sair da página (e antes de `useFocoQueNaoSePerde`
 * conferir), sem passar por outro lugar no meio.
 */
export function useFocoDeVolta(folha?: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const antes = document.activeElement;
    // A folha modal (`aria-modal`): o resto da tela do Truco fica inerte e o Tab dá a volta dentro dela.
    const soltar = folha?.current ? prenderFoco(folha.current) : undefined;
    return () => {
      // Primeiro o fundo volta a valer: o foco não entra num elemento inerte.
      soltar?.();
      if (antes instanceof HTMLElement && antes.isConnected) antes.focus({ preventScroll: true });
    };
  }, [folha]);
}

/** Quantas folhas deixaram cada elemento inerte (uma folha pode abrir por cima de outra: o menu e as Regras). */
const inertesPorFolha = new WeakMap<Element, number>();

const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Prende o foco na `folha` (revisão final): o que está ao lado dela, até a raiz do Truco, fica
 * `inert` (fora do Tab, do toque e da árvore de acessibilidade, como o `aria-modal` promete), menos
 * os avisos (que ainda são lidos), e o Tab no último item volta ao primeiro (Shift+Tab, o contrário).
 * Devolve a função que solta.
 */
function prenderFoco(folha: HTMLElement): () => void {
  const raiz = folha.closest('.tc-jogo');
  const marcados: Element[] = [];
  for (let no: Element = folha; no !== raiz && no.parentElement; no = no.parentElement) {
    for (const irmao of no.parentElement.children) {
      if (irmao === no || irmao.matches('.tc-aviso, script, style')) continue;
      const n = inertesPorFolha.get(irmao) ?? 0;
      if (n === 0) irmao.setAttribute('inert', '');
      inertesPorFolha.set(irmao, n + 1);
      marcados.push(irmao);
    }
    if (!raiz) break;
  }
  const aoTeclar = (ev: KeyboardEvent) => {
    if (ev.key !== 'Tab') return;
    const itens = [...folha.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((e) => !e.closest('[inert]') && e.getClientRects().length > 0);
    if (itens.length === 0) return;
    const primeiro = itens[0]!;
    const ultimo = itens[itens.length - 1]!;
    const agora = document.activeElement;
    const dentro = agora instanceof Node && folha.contains(agora);
    if (ev.shiftKey ? agora === primeiro || !dentro : agora === ultimo || !dentro) {
      ev.preventDefault();
      (ev.shiftKey ? ultimo : primeiro).focus({ preventScroll: true });
    }
  };
  folha.addEventListener('keydown', aoTeclar);
  return () => {
    folha.removeEventListener('keydown', aoTeclar);
    for (const el of marcados) {
      const n = (inertesPorFolha.get(el) ?? 1) - 1;
      if (n <= 0) {
        inertesPorFolha.delete(el);
        el.removeAttribute('inert');
      } else inertesPorFolha.set(el, n);
    }
  };
}

/**
 * O foco não cai no começo da página quando o que estava focado some ou apaga (o TRUCO! gritado pelo
 * teclado, que vira "gritando…" e sai quando a mesa muda; o painel da resposta que fecha; o lugar vago
 * que apaga quando eu sento; o Levantar da mesa de arrumar): vai para `alvo()` (o que faz sentido na
 * tela: a mão, o meu lugar, o ⋮). Confere a cada desenho de quem chama e quando o foco sai de dentro
 * de `raiz` sem ir para lugar nenhum. Quem mudou o foco de propósito (as folhas que o devolvem ao
 * fechar) e quem tocou num canto vazio da tela não são atrapalhados.
 */
export function useFocoQueNaoSePerde(raiz: RefObject<HTMLElement | null>, alvo: (raiz: HTMLElement) => HTMLElement | null | undefined, montada = true): void {
  const ultimo = useRef<Element | null>(null);
  const alvoAgora = useRef(alvo);
  useLayoutEffect(() => {
    alvoAgora.current = alvo;
  });
  const conferir = useCallback(() => {
    const el = raiz.current;
    if (!el) return;
    const apagado = (e: Element | null) => e instanceof HTMLButtonElement && e.disabled;
    const agora = document.activeElement;
    const antes = ultimo.current;
    // Ainda focado, mas apagado (o navegador vai tirar o foco sem avisar); ou já sem foco porque o que
    // estava focado saiu da página ou apagou.
    const perdeu =
      agora !== null && agora !== document.body ? el.contains(agora) && apagado(agora) : antes !== null && (!antes.isConnected || apagado(antes));
    if (!perdeu) return;
    ultimo.current = null;
    alvoAgora.current(el)?.focus({ preventScroll: true });
  }, [raiz]);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const aoFocar = (ev: FocusEvent) => {
      ultimo.current = ev.target instanceof Element ? ev.target : null;
    };
    let espera: ReturnType<typeof setTimeout> | undefined;
    const aoSair = (ev: FocusEvent) => {
      if (ev.relatedTarget !== null) return;
      clearTimeout(espera);
      espera = setTimeout(conferir, 0);
    };
    el.addEventListener('focusin', aoFocar);
    el.addEventListener('focusout', aoSair);
    return () => {
      clearTimeout(espera);
      el.removeEventListener('focusin', aoFocar);
      el.removeEventListener('focusout', aoSair);
    };
    // `montada`: a raiz pode ainda não existir (a tela de "Entrando na sala…"); quando aparece, ouve.
  }, [raiz, conferir, montada]);
  useLayoutEffect(conferir);
}

/** Uma media query do CSS, acompanhando as mudanças (girar o celular, redimensionar a janela). */
export function useMidia(consulta: string): boolean {
  const assinar = useCallback(
    (avisar: () => void) => {
      const m = typeof matchMedia === 'function' ? matchMedia(consulta) : null;
      m?.addEventListener?.('change', avisar);
      return () => m?.removeEventListener?.('change', avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(assinar, () => (typeof matchMedia === 'function' ? matchMedia(consulta).matches : false));
}
