/**
 * Os sons e a vibração do Letras (design 5.4), todos originais e sintetizados, sobre o motor de
 * src/core/som/. Sessão `ambient`: toca junto com a música da pessoa e obedece à chave de silêncio do
 * iPhone. Quando cada um toca é de roteiro.ts e, na corrida, de corrida/andamento.ts. O acerto das
 * outras pessoas não toca: numa roda de 16 viraria barulho sem parar.
 */
import { sopro, tom, variar } from '../../core/som/blocos';
import { criarMotorDeSom, type Voz } from '../../core/som/motor';

export type NomeDoSom =
  | 'tecla'
  | 'apaga'
  | 'recusa'
  | 'nada'
  | 'outro'
  /** A escada: um degrau por letra certa da linha. */
  | 'lugar1'
  | 'lugar2'
  | 'lugar3'
  | 'lugar4'
  | 'lugar5'
  | 'vitoria'
  | 'naoDeu'
  /* A corrida. */
  | 'acerto'
  | 'preparar'
  | 'largada'
  | 'fim';

/** Sol, lá, dó, ré, mi: cinco notas que combinam em qualquer ordem e juntas viram o acorde. */
const ESCADA = [392, 440, 523.25, 587.33, 659.25];

/** O clique seco de um toque; mais grave ao apagar. */
const clique =
  (freq: number): Voz =>
  (s, t) => {
    tom(s, { t, dur: 0.02, freq: variar(freq), forma: 'triangle', vol: 0.16, ataque: 0.001 });
    sopro(s, { t, dur: 0.012, vol: 0.05, ataque: 0.001, filtro: { tipo: 'lowpass', freq: 2600 } });
  };

const degrau =
  (freq: number): Voz =>
  (s, t) =>
    tom(s, { t, dur: 0.22, freq, forma: 'triangle', vol: 0.15, ataque: 0.006 });

const abafado = { tipo: 'lowpass', freq: 420 } as const;

const VOZES: Readonly<Record<NomeDoSom, Voz>> = {
  tecla: clique(235),
  apaga: clique(155),
  recusa(s, t) {
    tom(s, { t, dur: 0.09, freq: 120, forma: 'triangle', vol: 0.24, filtro: abafado });
    tom(s, { t: t + 0.1, dur: 0.11, freq: 105, forma: 'triangle', vol: 0.24, filtro: abafado });
  },
  nada: (s, t) => tom(s, { t, dur: 0.05, freq: 110, forma: 'triangle', vol: 0.14 }),
  outro: (s, t) => tom(s, { t, dur: 0.09, freq: 300, vol: 0.1, ataque: 0.006 }),
  lugar1: degrau(ESCADA[0]),
  lugar2: degrau(ESCADA[1]),
  lugar3: degrau(ESCADA[2]),
  lugar4: degrau(ESCADA[3]),
  lugar5: degrau(ESCADA[4]),
  vitoria(s, t) {
    ESCADA.forEach((freq, i) => {
      const em = t + i * 0.012;
      tom(s, { t: em, dur: 0.9, freq, forma: 'triangle', vol: 0.09, ataque: 0.006 });
      tom(s, { t: em, dur: 0.63, freq: freq * 2, vol: 0.025, ataque: 0.006 });
    });
    // O brilho agudo das faíscas.
    tom(s, { t: t + 0.06, dur: 0.5, freq: 1318.5, vol: 0.04, ataque: 0.006 });
  },
  naoDeu: (s, t) => tom(s, { t, dur: 0.5, freq: 330, forma: 'triangle', vol: 0.12, ataque: 0.01 }),

  /** A vitória em miniatura: as mesmas cinco notas, sem cauda. */
  acerto(s, t) {
    ESCADA.forEach((freq, i) => {
      const em = t + i * 0.012;
      tom(s, { t: em, dur: 0.35, freq, forma: 'triangle', vol: 0.09, ataque: 0.006 });
      tom(s, { t: em, dur: 0.24, freq: freq * 2, vol: 0.025, ataque: 0.006 });
    });
  },
  /** 3, 2, 1: três toques fechados; na largada, um aberto, uma oitava acima. */
  preparar: (s, t) => tom(s, { t, dur: 0.12, freq: ESCADA[0], forma: 'triangle', vol: 0.16, ataque: 0.004 }),
  largada(s, t) {
    tom(s, { t, dur: 0.6, freq: ESCADA[0] * 2, forma: 'triangle', vol: 0.15, ataque: 0.006 });
    tom(s, { t, dur: 0.45, freq: ESCADA[0] * 3, vol: 0.035, ataque: 0.006 });
  },
  /** A corrida acabou, e não fui eu que ganhei: duas notas descendo. */
  fim(s, t) {
    tom(s, { t, dur: 0.3, freq: ESCADA[2], forma: 'triangle', vol: 0.15, ataque: 0.006 });
    tom(s, { t: t + 0.2, dur: 0.7, freq: ESCADA[0], forma: 'triangle', vol: 0.15, ataque: 0.006 });
  },
};

/** O aparelho vibra: a opção só aparece onde faz diferença. */
export const temVibracao = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0;

export const som = criarMotorDeSom<NomeDoSom>({
  sessao: 'ambient',
  volume: 0.9,
  tetoDeVozes: 32,
  frequentes: new Set<NomeDoSom>(['tecla', 'apaga', 'nada', 'outro']),
  vozes: VOZES,
});
