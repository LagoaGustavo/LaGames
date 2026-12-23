/**
 * O roteiro de um palpite (design 5): do que ele acendeu, quando cada casa mostra a sua dica, os sons,
 * a vibração, a festa e a folha do resultado. Puro: quem conta o tempo é o andamento
 * (solo/andamento.ts); quem anima, efeitos.ts; quem toca, som.ts.
 *
 * Tudo em ms, a partir do TENTAR. No movimento reduzido nada espera: as dicas aparecem juntas, a barra
 * já vem formada, e as notas que tocariam em sequência tocam de uma vez.
 */
import type { Como } from './corrida/tipos';
import type { Dica } from './motor/dicas';
import type { NomeDoSom } from './som';

/** Entre uma casa e a seguinte. */
export const ENTRE_CASAS_MS = 85;
/** Cada dica cresce no lugar. */
export const DICA_MS = 160;
/** A palavra recusada: o trilho vai e volta. */
export const RECUSA_MS = 240;
/** Quando a última ponte fecha e a linha vira uma barra só. */
export const FESTA_EM_MS = 480;
/** A festa inteira, até a folha do resultado subir. */
export const FESTA_MS = 900;
/** Não deu: a folha sobe depois de a última dica assentar. */
export const SEM_ACERTO_EM_MS = 900;
/** Movimento reduzido: o tempo de ver as últimas dicas, ou a barra, antes da folha. */
export const FOLHA_NO_REDUZIDO_MS = 300;
/** Enquanto sobe (o tempo de pl-sobe, em palavra.css), a folha não ouve toques: ninguém a viu ainda. */
export const FOLHA_SURDA_MS = 240;

/** A festa por dentro, a partir de FESTA_EM_MS (design 5.2). */
export const FESTA = {
  barra: 340,
  salto: 240,
  entreSaltos: 42,
  luz: 560,
  brilho: 580,
  faiscasDepois: 40,
  faiscas: 640,
  /** As outras linhas caem a 40% e, com a folha, voltam. */
  apagar: 160,
  acender: 240,
} as const;

/** Vibração (design 5.4), no formato do navegador: vibra, para, vibra. */
export const VIBRA = { recusa: 30, acerto: [20, 40, 60], fim: 80 } as const satisfies Record<string, number | readonly number[]>;

export interface SomNoRoteiro {
  nome: NomeDoSom;
  emMs: number;
}

export interface Roteiro {
  /** Quando cada casa mostra a sua dica. */
  casas: readonly number[];
  sons: readonly SomNoRoteiro[];
  /** Quando a linha vira a barra da vitória; null: não acertou. */
  festaEm: number | null;
  /** Quando a folha do resultado sobe; null: o jogo continua. */
  folhaEm: number | null;
}

/** Um degrau da escada por letra certa da linha: só a palavra inteira chega ao topo. */
function notasDas(dicas: readonly Dica[]): NomeDoSom[] {
  let degrau = 0;
  return dicas.map((dica) => (dica === 2 ? (`lugar${++degrau}` as NomeDoSom) : dica ? 'outro' : 'nada'));
}

export function roteiroDoPalpite(dicas: readonly Dica[], fim: null | 'acertou' | 'naoDeu', reduzido: boolean): Roteiro {
  const passo = reduzido ? 0 : ENTRE_CASAS_MS;
  const casas = dicas.map((_, i) => i * passo);
  const festaEm = fim !== 'acertou' ? null : reduzido ? 0 : FESTA_EM_MS;
  const folhaEm = !fim ? null : reduzido ? FOLHA_NO_REDUZIDO_MS : festaEm === null ? SEM_ACERTO_EM_MS : festaEm + FESTA_MS;

  const notas = notasDas(dicas).map((nome, i) => ({ nome, emMs: casas[i] }));
  // Juntas, cada nota uma vez só; e, na vitória, o acorde já é a escada inteira.
  const sons: SomNoRoteiro[] = !reduzido ? notas : festaEm === null ? [...new Map(notas.map((n) => [n.nome, n])).values()] : [];
  if (festaEm !== null) sons.push({ nome: 'vitoria', emMs: festaEm });
  else if (folhaEm !== null) sons.push({ nome: 'naoDeu', emMs: folhaEm });
  return { casas, sons, festaEm, folhaEm };
}

/* ------------------------------------------------------------------ A corrida */

/**
 * O acerto na corrida (design 5.3), em menos de 1 s: a barra fecha, salta com a luz, encolhe e voa para
 * o contador. A grade nova já entra por baixo aos 180 ms, e as teclas escrevem nela desde a resposta.
 */
export const RAPIDO = {
  entreCasas: 28,
  dica: 110,
  /** As outras linhas da palavra que saiu somem. */
  apagarDepois: 60,
  apagar: 140,
  festaEm: 230,
  barra: 200,
  salto: 150,
  entreSaltos: 14,
  luz: 240,
  brilho: 260,
  voaEm: 450,
  voo: 250,
  contaEm: 690,
  pulso: 220,
  entraEm: 180,
  saiEm: 720,
} as const;
/** A grade nova sobe um pouco e aparece; a que não deu some. */
export const ENTRA_MS = 220;
export const SOME_MS = 160;
/** Errou as 6: o tempo de ver as últimas dicas. */
const PERDEU_EM_MS = 560;
/** Pulou: a nova entra quase junto. */
const PULOU_EM_MS = 60;

export interface RoteiroDoFechamento {
  casas: readonly number[];
  sons: readonly SomNoRoteiro[];
  /** Só na certa: quando a linha vira a barra, quando ela voa e quando o contador soma. */
  festaEm: number | null;
  voaEm: number | null;
  contaEm: number | null;
  /** Quando a grade nova começa a entrar, e quando a velha deixa a tela. */
  entraEm: number;
  saiEm: number;
}

/** Uma palavra da corrida acabou: do último palpite respondido (vazio, se pulou) à grade nova. */
export function roteiroDoFechamento(dicas: readonly Dica[], como: Como, reduzido: boolean): RoteiroDoFechamento {
  const certa = como === 'certa';
  if (reduzido) {
    // A barra aparece pronta, o contador muda e a palavra nova toma o lugar.
    const troca = como === 'pulada' ? 0 : FOLHA_NO_REDUZIDO_MS;
    const sons = certa ? [{ nome: 'acerto' as const, emMs: 0 }] : dicas.length ? [{ nome: 'naoDeu' as const, emMs: 0 }] : [];
    return { casas: dicas.map(() => 0), sons, festaEm: certa ? 0 : null, voaEm: null, contaEm: certa ? troca : null, entraEm: troca, saiEm: troca };
  }
  if (certa) {
    const { entreCasas, festaEm, voaEm, contaEm, entraEm, saiEm } = RAPIDO;
    return { casas: dicas.map((_, i) => i * entreCasas), sons: [{ nome: 'acerto', emMs: festaEm }], festaEm, voaEm, contaEm, entraEm, saiEm };
  }
  const entraEm = dicas.length ? PERDEU_EM_MS : PULOU_EM_MS;
  const casas = dicas.map((_, i) => i * ENTRE_CASAS_MS);
  const sons: SomNoRoteiro[] = notasDas(dicas).map((nome, i) => ({ nome, emMs: casas[i] }));
  if (dicas.length) sons.push({ nome: 'naoDeu', emMs: entraEm });
  return { casas, sons, festaEm: null, voaEm: null, contaEm: null, entraEm, saiEm: entraEm + SOME_MS };
}

/* ------------------------------------------------------------------ As faíscas */

export interface Faisca {
  /** De onde sai, em % da linha. */
  x: number;
  y: number;
  /** Até onde vai e o tamanho, em px. */
  dx: number;
  dy: number;
  lado: number;
  /** As formas do jogo: peça cheia, peça coral e anel. */
  tipo: 'certo' | 'festa' | 'anel';
}

const LONGE_E_TAMANHO = [
  { dy: [20, 30], lado: [14, 10], tipos: ['certo', 'festa', 'certo', 'festa'] },
  { dy: [54, 44], lado: [7, 9], tipos: ['festa', 'anel', 'certo', 'anel'] },
] as const;
const LADEIRA = [-6, -2, 2, 6];

/**
 * 16 faíscas, sempre as mesmas: 4 de cada uma das 4 emendas, onde uma letra se juntou à outra, duas
 * para cima e duas para baixo. Assim passam entre as letras, não por cima.
 */
export const FAISCAS: readonly Faisca[] = LADEIRA.flatMap((ladeira, emenda) =>
  [-1, 1].flatMap((sentido) =>
    LONGE_E_TAMANHO.map(({ dy, lado, tipos }, longe) => {
      const vez = emenda + (sentido > 0 ? 1 : 0);
      return { x: 20 * (emenda + 1), y: sentido < 0 ? 0 : 100, dx: ladeira * (1 + longe), dy: sentido * dy[vez % 2], lado: lado[vez % 2], tipo: tipos[vez % 4] };
    }),
  ),
);
