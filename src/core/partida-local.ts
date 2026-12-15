/**
 * Motor do modo "um aparelho": aplica as regras de um jogo no próprio celular.
 *
 * Usa o mesmo contrato `RegrasOnline` das salas (src/core/sala/contrato.ts),
 * então as regras de um jogo são escritas uma vez e rodam aqui (Fase 2) e no
 * servidor (Fase 3). Ação recusada vira um `aviso`; nada lança erro para a tela.
 */
import { AcaoInvalida, type RegrasOnline } from './sala/contrato';

export interface EstadoDaPartidaLocal<Estado> {
  estado: Estado;
  /** Última ação recusada. `em` muda a cada aviso, para a tela mostrar de novo. */
  aviso: { mensagem: string; em: number } | null;
}

export interface PartidaLocal<Estado> {
  readonly atual: EstadoDaPartidaLocal<Estado>;
  /** Aplica uma ação; recusada, vira aviso. */
  enviar(acao: unknown): void;
  /** Avisa a cada mudança em `atual`. Devolve a função que cancela. */
  assinar(aoMudar: () => void): () => void;
}

export interface OpcoesDaPartidaLocal<Estado> {
  /** Estado para retomar (um save já validado pelo jogo). Sem ele, `regras.inicial()`. */
  retomar?: Estado;
  /** Chamado depois de cada ação aceita (o jogo salva aqui). */
  aoMudar?: (estado: Estado) => void;
  /** Relógio e sorteio (substituíveis nos testes). */
  agora?: () => number;
  aleatorio?: () => number;
}

/** Autor das ações no modo um aparelho: quem segura o celular. */
export const AUTOR_LOCAL = 'local';

export function criarPartidaLocal<Estado, Acao, Visao>(
  regras: RegrasOnline<Estado, Acao, Visao>,
  opcoes: OpcoesDaPartidaLocal<Estado> = {},
): PartidaLocal<Estado> {
  const { agora = Date.now, aleatorio = Math.random } = opcoes;
  const ouvintes = new Set<() => void>();
  let atual: EstadoDaPartidaLocal<Estado> = { estado: opcoes.retomar ?? regras.inicial(), aviso: null };

  const mudar = (proximo: EstadoDaPartidaLocal<Estado>) => {
    atual = proximo;
    for (const ouvinte of ouvintes) ouvinte();
  };

  return {
    get atual() {
      return atual;
    },
    enviar(entrada) {
      try {
        const acao = regras.lerAcao(entrada);
        const estado = regras.aplicar(atual.estado, acao, { autor: AUTOR_LOCAL, jogadores: [], agora: agora(), aleatorio });
        mudar({ estado, aviso: null });
        opcoes.aoMudar?.(estado);
      } catch (erro) {
        if (!(erro instanceof AcaoInvalida)) console.error('Regra do jogo falhou:', erro);
        const mensagem = erro instanceof AcaoInvalida ? erro.message : 'Algo deu errado com essa ação.';
        mudar({ ...atual, aviso: { mensagem, em: agora() } });
      }
    },
    assinar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
  };
}
