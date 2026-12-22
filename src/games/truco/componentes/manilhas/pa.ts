/**
 * A fachada do "PA!" das manilhas: a mão (etapa 6) chama `tocarPA` quando abre e chama o que ela
 * devolve quando fecha, sem saber qual estilo está ativo. O plano (quem toca, quando, quanto
 * vibra) vem de manilhas/roteiro.ts; o efeito de cada estilo mora no módulo dele (estilos.ts:
 * o Naipe vivo em NaipeVivo.tsx e paDoNaipeVivo.ts; a Carta rara em CartaRara.tsx e
 * paDaCartaRara.ts).
 *
 * As camadas já ficam montadas nas cartas (CartaNaMao) e no palco (FundoDoPA, CeuDoPA): o PA só
 * anima `transform` e `opacity` do que já está desenhado, mais as partículas soltas no céu.
 *
 * Enquanto o dedo segura, a mão repassa por onde ele anda (`.dedo(x, y)` do que `tocarPA`
 * devolve): a Carta rara inclina a carta e move o reflexo do metal; o Naipe vivo não usa.
 */
import { planoDoPA, type EstiloDasManilhas, type ForcaDaManilha, type Leque, type PassoDoPA, type TipoDePA } from '../../manilhas/roteiro';
import { moduloDoEstilo } from './estilos';
import { Sessao, vibrar } from './sessao';

/** As camadas do palco (a mesa inteira), montadas pela tela que tem a mão. */
export interface PalcoDoPA {
  /** Por cima de tudo, do tamanho do palco: onde voam as partículas (`<CeuDoPA />`). */
  ceu: HTMLElement;
  /** Atrás da mão: o que acende a mesa, como o clarão do zap (`<FundoDoPA estilo />`). */
  fundo?: HTMLElement | null;
  /** O que treme na explosão do zap (a mesa, com a mão e o céu dentro). */
  tremor?: HTMLElement | null;
}

export interface PedidoDoPA {
  estilo: EstiloDasManilhas;
  /**
   * O elemento que a mão posiciona para cada carta, na ordem das cartas (irmãos entre si: o PA
   * muda o z-index dele para a manilha vir para a frente), com a `CartaNaMao` dentro.
   */
  vagas: readonly (HTMLElement | null)[];
  /** A força de cada carta, na mesma ordem (0 = carta comum). */
  forcas: readonly (ForcaDaManilha | 0)[];
  palco: PalcoDoPA;
  /** `'completo'` na 1ª abertura da mão, `'curto'` ao reabrir (`criarMemoriaDoPA`). */
  pa: TipoDePA;
  /** Vibrar ou não (segue o Som da Config: desligado, sem vibração). Mesmo ligado, só onde dá. */
  vibrar: boolean;
  /** Movimento reduzido: nada se mexe; as manilhas aparecem já no estado parado. */
  reduzido: boolean;
  /** O leque aberto: sem ele, as vizinhas não abrem espaço (ex.: cartas lado a lado). */
  leque?: Leque;
  /** Todas ao mesmo tempo (só a página de conferência). */
  juntas?: boolean;
}

/** O que um estilo recebe para tocar o PA de uma manilha. */
export interface ContextoDoPA {
  sessao: Sessao;
  palco: PalcoDoPA;
  vagas: readonly (HTMLElement | null)[];
  /** A `CartaNaMao` (`.tc-mn`) de cada vaga. */
  cartas: readonly (HTMLElement | null)[];
  pa: TipoDePA;
  reduzido: boolean;
  leque: Leque | undefined;
  plano: readonly PassoDoPA[];
}

/** Um estilo de manilha, do lado do movimento. */
export interface EstiloDoPA {
  /** Logo ao abrir, antes do 1º PA, com as cartas ainda virando (ex.: trazer a 1ª manilha para a frente). */
  preparar?(contexto: ContextoDoPA): void;
  /**
   * O PA de uma manilha, na hora do plano. No movimento reduzido, todas logo ao abrir: o estilo só
   * mostra o estado parado (ou esmaece até ele).
   */
  tocar(contexto: ContextoDoPA, passo: PassoDoPA): void;
  /**
   * O dedo (ou o mouse) andou, em px da página: no máximo uma vez por quadro e nunca no movimento
   * reduzido. O que mudar aqui volta ao normal quando a sessão é cancelada (quem muda registra).
   */
  dedo?(contexto: ContextoDoPA, x: number, y: number): void;
}

/**
 * O que `tocarPA` devolve: chamar desliga tudo na hora (a mão fechou, a mão mudou, a tela saiu);
 * `dedo(x, y)` repassa por onde o dedo anda (px da página, como `clientX`/`clientY`), do toque que
 * abriu a mão até ela fechar. Depois de desligado, `dedo` não faz nada.
 */
export interface PararPA {
  (): void;
  dedo(x: number, y: number): void;
}

const NADA: PararPA = Object.assign(() => undefined, { dedo: () => undefined });

/**
 * Toca o PA das manilhas da mão que acabou de abrir e devolve o que desliga tudo na hora (a mão
 * fechou, a mão mudou, a tela saiu) e repassa o dedo (`PararPA`). Sem manilha (ou com o estilo
 * ainda não carregado), não faz nada.
 */
export function tocarPA(pedido: PedidoDoPA): PararPA {
  const movimento = moduloDoEstilo(pedido.estilo)?.pa;
  const plano = planoDoPA(pedido.estilo, pedido.forcas, pedido.pa, pedido.juntas);
  if (!movimento || plano.length === 0) return NADA;
  const sessao = new Sessao();
  const contexto: ContextoDoPA = {
    sessao,
    palco: pedido.palco,
    vagas: pedido.vagas,
    cartas: pedido.vagas.map((v) => (v?.classList.contains('tc-mn') ? v : (v?.querySelector<HTMLElement>('.tc-mn') ?? null))),
    pa: pedido.pa,
    reduzido: pedido.reduzido,
    leque: pedido.leque,
    plano,
  };
  let vibrou = false;
  const comecar = (passo: PassoDoPA) => {
    if (pedido.vibrar && passo.vibrar.length) {
      vibrar(passo.vibrar);
      vibrou = true;
    }
    movimento.tocar(contexto, passo);
  };
  if (pedido.reduzido) plano.forEach(comecar);
  else {
    movimento.preparar?.(contexto);
    // O que começa já na abertura vai no 1º quadro da mão aberta (junto com a virada), não numa
    // tarefa à parte logo depois dele: com a CPU lenta, seriam dois quadros longos seguidos.
    for (const passo of plano) {
      if (passo.atraso > 0) sessao.depois(passo.atraso, () => comecar(passo));
      else sessao.noQuadro(() => comecar(passo));
    }
  }
  let ligado = true;
  // O dedo: o último ponto de cada quadro (o `pointermove` vem mais vezes que os quadros).
  let ponto: { x: number; y: number } | null = null;
  const parar = () => {
    ligado = false;
    ponto = null;
    sessao.cancelar();
    if (vibrou) vibrar(0);
  };
  return Object.assign(parar, {
    dedo(x: number, y: number) {
      if (!ligado || pedido.reduzido || !movimento.dedo) return;
      const pedidoAntes = ponto !== null;
      ponto = { x, y };
      if (pedidoAntes) return;
      sessao.noQuadro(() => {
        const p = ponto;
        ponto = null;
        if (p) movimento.dedo?.(contexto, p.x, p.y);
      });
    },
  });
}
