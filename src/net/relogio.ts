/**
 * Acerto do relógio do celular pelo do servidor (docs/fase-3-papelito.md, seção 2).
 * Funções puras, testadas em relogio.test.ts.
 *
 * Cada mensagem `estado` traz `agora` (relógio do servidor no envio). Ela chega
 * depois de um atraso de rede `d` desconhecido, então
 *
 *   ajuste verdadeiro = agora − chegada + d,   com d ≥ 0.
 *
 * `agora − chegada` é um piso: nunca passa do ajuste verdadeiro. A mensagem que
 * chegou mais rápido é a que mais se aproxima dele, por isso vale o **maior** piso
 * das amostras recentes. Uma mensagem atrasada (rede lenta, app voltando do fundo)
 * dá um piso baixo e é ignorada: o ajuste não pula para trás por ruído. Ao piso se
 * soma metade da menor ida e volta medida pelo ping/pong (o atraso mínimo de ida).
 */

export interface MedidasDoRelogio {
  /** Pisos das mensagens recentes (`agora − chegada`), com a hora local da chegada. */
  readonly pisos: readonly { readonly piso: number; readonly em: number }[];
  /** Idas e voltas recentes do ping/pong (ms). */
  readonly idasEVoltas: readonly number[];
}

export const MEDIDAS_VAZIAS: MedidasDoRelogio = { pisos: [], idasEVoltas: [] };

/** Quantas amostras guardar, e por quanto tempo (o relógio do celular escorrega devagar). */
const MAXIMO_DE_PISOS = 20;
const VALIDADE_DO_PISO_MS = 5 * 60_000;
const MAXIMO_DE_IDAS_E_VOLTAS = 5;
/** Uma ida e volta maior que isso não é medida, é engasgo (o ping espera até 10 s). */
const IDA_E_VOLTA_MAXIMA_MS = 5_000;

/** Anota uma mensagem `estado`: `agoraDoServidor` dela e `chegada` no relógio local. */
export function anotarEstado(medidas: MedidasDoRelogio, agoraDoServidor: number, chegada: number): MedidasDoRelogio {
  if (!Number.isFinite(agoraDoServidor) || !Number.isFinite(chegada)) return medidas;
  const pisos = [...medidas.pisos, { piso: agoraDoServidor - chegada, em: chegada }]
    // Fora da validade ou de antes de um ajuste do relógio do celular (chegada "no futuro"): sai.
    .filter((p) => chegada - p.em < VALIDADE_DO_PISO_MS && p.em <= chegada)
    .slice(-MAXIMO_DE_PISOS);
  return { ...medidas, pisos };
}

/** Anota uma ida e volta do ping/pong (ms). Valores absurdos são descartados. */
export function anotarIdaEVolta(medidas: MedidasDoRelogio, ms: number): MedidasDoRelogio {
  if (!Number.isFinite(ms) || ms < 0 || ms > IDA_E_VOLTA_MAXIMA_MS) return medidas;
  return { ...medidas, idasEVoltas: [...medidas.idasEVoltas, ms].slice(-MAXIMO_DE_IDAS_E_VOLTAS) };
}

/**
 * Quanto somar ao `Date.now()` do celular para chegar ao relógio do servidor
 * (0 sem nenhuma mensagem). Arredondado para o milissegundo.
 */
export function calcularAjuste(medidas: MedidasDoRelogio): number {
  if (medidas.pisos.length === 0) return 0;
  const piso = Math.max(...medidas.pisos.map((p) => p.piso));
  const meiaIdaEVolta = medidas.idasEVoltas.length > 0 ? Math.min(...medidas.idasEVoltas) / 2 : 0;
  return Math.round(piso + meiaIdaEVolta);
}
