/**
 * Os sons e a vibração do Mahjong (design, seção 7), sintetizados na hora (0 KB, offline) sobre o
 * motor de src/core/som/.
 *
 * - Sessão `ambient` no iPhone: mistura com a música da pessoa e obedece à chave de silêncio.
 * - Tudo é a mesma madeira: um corpo grave que cai rápido e um estalo de ruído, como um carimbo.
 * - Cada par toca um semitom acima do anterior: a mesa inteira vai subindo. Uma nota, um som com
 *   nome próprio, porque o motor abaixa o MESMO som repetido em 60 ms, e os carimbos vêm mais juntos.
 */
import { sopro, tom } from '../../core/som/blocos';
import { criarMotorDeSom, type Saida, type Voz } from '../../core/som/motor';

interface Batida {
  /** A nota em que o corpo assenta (Hz). */
  nota: number;
  dur: number;
  forca: number;
  /** O contato: volume e altura do ruído. */
  estalo?: number;
  brilho?: number;
  forma?: OscillatorType;
}

function bater(s: Saida, t: number, { nota, dur, forca, estalo = 0, brilho = 1800, forma = 'sine' }: Batida): void {
  tom(s, { t, dur, freq: nota, vol: forca, forma, ataque: 0.003 });
  if (!estalo) return;
  // O tranco: começa mais agudo e cai na nota.
  tom(s, { t, dur: 0.02, freq: nota * 1.6, freqFim: nota, vol: forca * 0.5, ataque: 0.001 });
  sopro(s, { t, dur: 0.035, vol: estalo, ataque: 0.0005, filtro: { tipo: 'bandpass', freq: brilho, q: 1.2 } });
}

/** A maior mesa tem 72 peças. */
const MAXIMO_DE_PARES = 36;

const VOZES: Record<string, Voz> = {
  escolher: (s, t) => bater(s, t, { nota: 620, dur: 0.045, forca: 0.11, estalo: 0.11, brilho: 2600 }),
  presa: (s, t) => bater(s, t, { nota: 120, dur: 0.06, forca: 0.15, estalo: 0.06, brilho: 500 }),
  semSaida(s, t) {
    bater(s, t, { nota: 147, dur: 0.3, forca: 0.13, forma: 'triangle' });
    bater(s, t + 0.2, { nota: 110, dur: 0.42, forca: 0.13, forma: 'triangle' });
  },
  rearranjar(s, t) {
    for (let i = 0; i < 14; i++) {
      const quando = t + i * 0.036 + Math.random() * 0.02;
      bater(s, quando, { nota: 300 + Math.random() * 420, dur: 0.04, forca: 0.08, estalo: 0.15, brilho: 1400 + Math.random() * 1600 });
    }
  },
  // A última batida, a grande, e um Sol maior que se abre por cima.
  acorde(s, t) {
    bater(s, t, { nota: 62, dur: 0.34, forca: 0.5, estalo: 0.45, brilho: 700 });
    [196, 246.9, 293.7, 392].forEach((nota, k) => bater(s, t + 0.03 + k * 0.045, { nota, dur: 1.1, forca: 0.1, forma: 'triangle' }));
  },
};
for (let k = 0; k < MAXIMO_DE_PARES; k++) {
  VOZES[`par${k}`] = (s, t) => {
    bater(s, t, { nota: 130 * 2 ** (k / 12), dur: 0.15, forca: 0.3, estalo: 0.3, brilho: 1500 });
    bater(s, t, { nota: 78, dur: 0.1, forca: 0.27 });
  };
  VOZES[`carimbo${k}`] = (s, t) => bater(s, t, { nota: 170 + k * 6, dur: 0.06, forca: 0.16, estalo: 0.2, brilho: 1300 + k * 25 });
}

const motor = criarMotorDeSom<string>({
  sessao: 'ambient',
  volume: 0.8,
  tetoDeVozes: 24,
  frequentes: new Set(Object.keys(VOZES).filter((nome) => /^(escolher|presa|carimbo)/.test(nome))),
  vozes: VOZES,
});

const doPar = (k: number) => Math.min(MAXIMO_DE_PARES - 1, Math.max(0, k));

/** Quando as duas peças se encontram, contado do toque (ms). */
export const ENCONTRO_MS = 140;
/** O aviso espera o par sair, para as notas não caírem em cima da batida (ms). */
const AVISO_MS = 300;

/** Os carimbos e o acorde ainda por tocar. Vão por timer porque o motor não desmarca som já marcado. */
let festa: ReturnType<typeof setTimeout>[] = [];

function pararFesta() {
  festa.forEach(clearTimeout);
  festa = [];
}

export const som = {
  /** Cria e destrava o áudio. Chamar dentro de um toque (o navegador só libera áudio num gesto). */
  destravar(): void {
    motor.destravar();
  },
  /** Ao sair do jogo: fecha o áudio e devolve a sessão do iPhone ao normal. */
  desligar(): void {
    pararFesta();
    motor.desligar();
  },
  ligar(sim: boolean): void {
    motor.ligar(sim);
  },
  ligarVibracao(sim: boolean): void {
    motor.ligarVibracao(sim);
  },
  escolher(): void {
    motor.tocar('escolher');
  },
  /** Uma vibração curta, para quem acabou de ligá-la. */
  vibrar(): void {
    motor.vibrar(12);
  },
  /** Um par saiu; `antes` é quantos já tinham saído. Sem a animação, a batida é na hora (`emMs` 0). */
  par(antes: number, emMs = ENCONTRO_MS): void {
    motor.tocar(`par${doPar(antes)}`, { emMs });
    motor.vibrar(12);
  },
  presa(): void {
    motor.tocar('presa');
  },
  semSaida(): void {
    motor.tocar('semSaida', { emMs: AVISO_MS });
  },
  rearranjar(): void {
    motor.tocar('rearranjar');
  },
  /**
   * A mesa limpa virou folheto: um toque em cada instante de `carimbos` e o acorde no fim (ms a partir de
   * agora). Com menos movimento, `folheto([], 0)`: só o acorde.
   */
  folheto(carimbos: readonly number[], fim: number): void {
    pararFesta();
    motor.vibrar([20, 60, 40]);
    festa = carimbos.map((em, k) => setTimeout(() => motor.tocar(`carimbo${doPar(k)}`), em));
    festa.push(setTimeout(() => som.pular(), fim));
  },
  /** Um toque pulou a festa: cala os carimbos que faltam e toca já o acorde. Se ele já tocou, nada. */
  pular(): void {
    if (!festa.length) return;
    pararFesta();
    motor.tocar('acorde');
  },
};
