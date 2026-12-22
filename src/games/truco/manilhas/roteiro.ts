/**
 * O "PA!" das manilhas (design 2.6 e 5.3): quando toca, quanto dura, como vibra e quantas
 * partículas solta, em cada estilo e em cada força. Puro, sem DOM: quem desenha é
 * `componentes/manilhas/`, e este módulo só decide.
 *
 * Decisão do dono (21/12/2026): dois estilos. O **Naipe vivo** é o padrão; a **Carta rara** é a
 * opção da Config (etapa 11), sem fogo no zap.
 *
 * - O PA completo toca na 1ª vez que a mão abre; reabrir na mesma mão toca o curto; numa mão nova,
 *   o completo de novo (`criarMemoriaDoPA`).
 * - Com 2 ou mais manilhas na mão, da mais fraca para a mais forte (`planoDoPA`). Só a mais forte
 *   vibra (design 5.7: no máximo uma vibração por evento) e, na Carta rara, escurece a mesa.
 * - Sem som nenhum: o som contaria à mesa que você tem manilha.
 * - No máximo `TETO_DE_PARTICULAS` partículas soltas ao mesmo tempo.
 */
import type { Carta } from '../motor/cartas';
import { nivelDeManilha } from '../motor/forca';

export type EstiloDasManilhas = 'naipe-vivo' | 'carta-rara';

export const ESTILOS_DAS_MANILHAS: readonly EstiloDasManilhas[] = ['naipe-vivo', 'carta-rara'];

/** O estilo de quem nunca mexeu na Config (a preferência fica em preferencias.ts). */
export const ESTILO_PADRAO: EstiloDasManilhas = 'naipe-vivo';

/** 1 pica-fumo ♦, 2 espadilha ♠, 3 copas ♥, 4 zap ♣ (como `FORCA_DA_MANILHA` de cartas/pecas.ts). */
export type ForcaDaManilha = 1 | 2 | 3 | 4;

/**
 * A força de uma carta da mão para as manilhas (`CartaNaMao.forca`, `PedidoDoPA.forcas`): de 1
 * (pica-fumo) a 4 (zap) se ela é manilha com esta vira; 0 se é comum. Quem sabe é o motor.
 */
export function forcaNaMao(carta: Carta, vira: Carta): ForcaDaManilha | 0 {
  const nivel = nivelDeManilha(carta, vira);
  return nivel === null ? 0 : ((nivel + 1) as ForcaDaManilha);
}

export type TipoDePA = 'completo' | 'curto';

/** Partículas soltas na tela ao mesmo tempo, somando todas as manilhas (design 5.3). */
export const TETO_DE_PARTICULAS = 30;

export interface ReceitaDoPA {
  /** Duração em ms. */
  duracao: number;
  /** Padrão do `navigator.vibrate` (ligado, desligado, ligado…), crescendo com a força. */
  vibrar: readonly number[];
  /**
   * Partículas de cada rajada do efeito; o que cada rajada é depende do estilo:
   * - Naipe vivo: pica-fumo [losangos de ouro]; espadilha [faíscas da entrada da lâmina, da
   *   saída]; copas [corações do 1º TUM, do 2º]; zap [brasas da explosão].
   * - Carta rara: [faíscas no alto do salto]; no zap completo, [no alto, na batida na mesa].
   */
  rajadas: readonly number[];
}

type ReceitasDoEstilo = Readonly<Record<ForcaDaManilha, Readonly<Record<TipoDePA, ReceitaDoPA>>>>;

const RECEITAS: Readonly<Record<EstiloDasManilhas, ReceitasDoEstilo>> = {
  // Um toque; tic-SHING; tum-tum, tum-tum; BUM.
  'naipe-vivo': {
    1: { completo: { duracao: 600, vibrar: [18], rajadas: [12] }, curto: { duracao: 300, vibrar: [10], rajadas: [5] } },
    2: { completo: { duracao: 850, vibrar: [12, 50, 40], rajadas: [5, 7] }, curto: { duracao: 400, vibrar: [22], rajadas: [2, 2] } },
    3: {
      completo: { duracao: 1100, vibrar: [50, 120, 35, 330, 45, 110, 30], rajadas: [7, 5] },
      curto: { duracao: 500, vibrar: [45, 110, 30], rajadas: [4] },
    },
    4: { completo: { duracao: 1400, vibrar: [90, 40, 60, 30, 220], rajadas: [24] }, curto: { duracao: 600, vibrar: [60, 40, 110], rajadas: [10] } },
  },
  // Um toque por ponto de força; o do zap termina longo.
  'carta-rara': {
    1: { completo: { duracao: 600, vibrar: [35], rajadas: [6] }, curto: { duracao: 300, vibrar: [15], rajadas: [] } },
    2: { completo: { duracao: 850, vibrar: [30, 50, 50], rajadas: [12] }, curto: { duracao: 380, vibrar: [20], rajadas: [4] } },
    3: { completo: { duracao: 1100, vibrar: [35, 40, 35, 40, 70], rajadas: [20] }, curto: { duracao: 460, vibrar: [25, 40, 25], rajadas: [6] } },
    4: {
      completo: { duracao: 1400, vibrar: [40, 30, 40, 30, 60, 40, 180], rajadas: [20, 10] },
      curto: { duracao: 600, vibrar: [30, 30, 60], rajadas: [8] },
    },
  },
};

export function receitaDoPA(estilo: EstiloDasManilhas, forca: ForcaDaManilha, pa: TipoDePA): ReceitaDoPA {
  return RECEITAS[estilo][forca][pa];
}

/**
 * Como os PAs de várias manilhas da mesma mão se arrumam no tempo. `inicio`: quando o 1º começa,
 * depois de a mão abrir (as cartas ainda estão virando).
 * - `encadeado` (Naipe vivo): cada PA é uma cena inteira; o seguinte começa `folga` ms depois de o
 *   anterior acabar.
 * - `sobreposto` (Carta rara): o seguinte começa `passo` ms depois do começo do anterior, e as
 *   partículas de todos dividem o teto.
 */
type Escalonamento = { inicio: number } & ({ tipo: 'encadeado'; folga: number } | { tipo: 'sobreposto'; passo: Readonly<Record<TipoDePA, number>> });

const ESCALONAMENTO: Readonly<Record<EstiloDasManilhas, Escalonamento>> = {
  'naipe-vivo': { inicio: 90, tipo: 'encadeado', folga: 80 },
  'carta-rara': { inicio: 0, tipo: 'sobreposto', passo: { completo: 320, curto: 150 } },
};

/** O PA de uma manilha dentro do plano da mão. */
export interface PassoDoPA {
  /** Posição da carta na mão. */
  indice: number;
  forca: ForcaDaManilha;
  /** Quando começa, em ms depois de a mão abrir. */
  atraso: number;
  duracao: number;
  /** Só a mais forte vibra; nas outras, vazio. */
  vibrar: readonly number[];
  /** As partículas de cada rajada (ver `ReceitaDoPA`), já dentro do teto. */
  rajadas: readonly number[];
  /** A mais forte da mão: vibra e, na Carta rara, escurece a mesa e empurra as vizinhas. */
  principal: boolean;
}

/**
 * O plano do PA de uma mão: as manilhas da mais fraca para a mais forte, cada uma com a sua hora.
 * `forcas`: a de cada carta, na ordem da mão (0 = carta comum). `juntas`: todas ao mesmo tempo (só
 * a página de conferência, "as 4 juntas"); aí as partículas dividem o teto.
 */
export function planoDoPA(estilo: EstiloDasManilhas, forcas: readonly (ForcaDaManilha | 0)[], pa: TipoDePA, juntas = false): PassoDoPA[] {
  const manilhas = forcas
    .flatMap((forca, indice) => (forca ? [{ forca, indice }] : []))
    .sort((a, b) => a.forca - b.forca) // estável: cada naipe tem uma manilha só, mas na dúvida vale a ordem da mão
    .map((m) => ({ ...m, receita: receitaDoPA(estilo, m.forca, pa) }));
  const escalonamento = ESCALONAMENTO[estilo];
  const pedidas = manilhas.reduce((soma, m) => soma + m.receita.rajadas.reduce((a, b) => a + b, 0), 0);
  const dividem = juntas || escalonamento.tipo === 'sobreposto';
  const fator = dividem && pedidas > TETO_DE_PARTICULAS ? TETO_DE_PARTICULAS / pedidas : 1;
  let quando = escalonamento.inicio;
  return manilhas.map(({ forca, indice, receita }, ordem) => {
    const atraso = juntas ? escalonamento.inicio : quando;
    quando += escalonamento.tipo === 'encadeado' ? receita.duracao + escalonamento.folga : escalonamento.passo[pa];
    const principal = ordem === manilhas.length - 1;
    return {
      indice,
      forca,
      atraso,
      duracao: receita.duracao,
      vibrar: principal ? receita.vibrar : [],
      rajadas: receita.rajadas.map((n) => Math.floor(n * fator)),
      principal,
    };
  });
}

/**
 * A regra do PA completo e do curto: devolve quem diz, a cada abertura da mão, qual dos dois toca.
 * `mao`: o que identifica a mão dada (o número dela na partida): a 1ª abertura de cada mão é
 * `'completo'`, as seguintes `'curto'`; uma mão nova volta ao completo.
 */
export function criarMemoriaDoPA(): (mao: string | number) => TipoDePA {
  let ultima: string | number | null = null;
  return (mao) => {
    const pa: TipoDePA = mao === ultima ? 'curto' : 'completo';
    ultima = mao;
    return pa;
  };
}

/**
 * O leque aberto da mão, em px do palco (quem monta a mão sabe; a etapa 6 passa). As manilhas que
 * vêm para a frente afastam as vizinhas a partir dele.
 */
export interface Leque {
  /** O centro de cada carta, na ordem da mão, a partir da borda esquerda do palco. */
  centros: readonly number[];
  /** A largura de uma carta aberta na tela (largura da carta × `escala`). */
  largura: number;
  /** Quanto a mão aberta cresce (design [7]: 1,1× em telas de até 360 px). */
  escala: number;
  /** A largura do palco: nenhuma carta sai dele. */
  larguraDoPalco: number;
}
