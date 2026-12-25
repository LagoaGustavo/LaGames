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
import { TEMPOS } from './componentes/tempos';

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

/** Uma tecla mecânica: o fundo macio, o clique seco por cima e, baixinho, ela voltando. */
function teclar(s: Saida, t: number, nota: number, peso: number): void {
  tom(s, { t, dur: 0.05 * peso, freq: nota * 1.5, freqFim: nota, vol: 0.11 * peso, ataque: 0.001 });
  sopro(s, { t, dur: 0.018, vol: 0.12, ataque: 0.0005, filtro: { tipo: 'bandpass', freq: nota * 13, q: 1.4 } });
  sopro(s, { t: t + 0.05, dur: 0.012, vol: 0.035, ataque: 0.0005, filtro: { tipo: 'bandpass', freq: nota * 17, q: 1.6 } });
}

/** A maior mesa tem 72 peças. */
const MAXIMO_DE_PARES = 36;

/** Cada tecla da montagem afunda num tom um pouco diferente, fora de ordem para não virar escala. */
const TECLAS = [205, 188, 221, 196, 178, 212, 191, 226];

const VOZES: Record<string, Voz> = {
  pegar: (s, t) => bater(s, t, { nota: 620, dur: 0.045, forca: 0.1, estalo: 0.1, brilho: 2600 }),
  devolver: (s, t) => bater(s, t, { nota: 350, dur: 0.055, forca: 0.13, estalo: 0.1, brilho: 1500 }),
  presa: (s, t) => bater(s, t, { nota: 120, dur: 0.06, forca: 0.15, estalo: 0.06, brilho: 500 }),
  // Dois toques numa caixa cheia.
  cheio(s, t) {
    bater(s, t, { nota: 165, dur: 0.07, forca: 0.2, estalo: 0.09, brilho: 700 });
    bater(s, t + 0.085, { nota: 139, dur: 0.09, forca: 0.2, estalo: 0.09, brilho: 600 });
  },
  // A barra de espaço, que fecha a montagem.
  barra: (s, t) => teclar(s, t, 122, 1.5),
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
TECLAS.forEach((nota, k) => {
  VOZES[`tecla${k}`] = (s, t) => teclar(s, t, nota, 1);
});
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
  frequentes: new Set(Object.keys(VOZES).filter((nome) => /^(pegar|devolver|presa|tecla|carimbo)/.test(nome))),
  vozes: VOZES,
});

const doPar = (k: number) => Math.min(MAXIMO_DE_PARES - 1, Math.max(0, k));

/** De uma tecla à outra, na montagem (ms). */
const ENTRE_TECLAS = 35;
/** As teclas são marcadas de poucas em poucas: soam no tempo certo com o aparelho ocupado, e ainda dá para parar. */
const TECLAS_POR_VEZ = 4;
const FOLGA_DAS_TECLAS = 20;

/** Os carimbos e o acorde ainda por tocar. Vão por timer porque o motor não desmarca som já marcado. */
let festa: ReturnType<typeof setTimeout>[] = [];

function pararFesta() {
  festa.forEach(clearTimeout);
  festa = [];
}

/** As teclas da montagem ainda por marcar. */
let montagem: ReturnType<typeof setTimeout>[] = [];

export const som = {
  /** Cria e destrava o áudio. Chamar dentro de um toque (o navegador só libera áudio num gesto). */
  destravar(): void {
    motor.destravar();
  },
  /** Ao sair do jogo: fecha o áudio e devolve a sessão do iPhone ao normal. */
  desligar(): void {
    pararFesta();
    som.pararMontagem();
    motor.desligar();
  },
  ligar(sim: boolean): void {
    motor.ligar(sim);
  },
  ligarVibracao(sim: boolean): void {
    motor.ligarVibracao(sim);
  },
  /** Uma peça sobe para o espaço. */
  pegar(): void {
    motor.tocar('pegar');
  },
  /** Uma peça volta à mesa. */
  devolver(): void {
    motor.tocar('devolver');
  },
  /** Uma vibração curta, para quem acabou de ligá-la. */
  vibrar(): void {
    motor.vibrar(12);
  },
  /** Um par saiu; `antes` é quantos já tinham saído. Sem a animação, a batida é na hora (`emMs` 0). */
  par(antes: number, emMs: number = TEMPOS.batida): void {
    motor.tocar(`par${doPar(antes)}`, { emMs });
    motor.vibrar(12);
  },
  presa(): void {
    motor.tocar('presa');
  },
  /** Não cabe mais nenhuma no espaço. */
  cheio(): void {
    motor.tocar('cheio');
  },
  rearranjar(): void {
    motor.tocar('rearranjar');
  },
  /** A mesa se monta: um teclado do começo ao fim de `duracaoMs`, com no máximo uma tecla por peça. */
  montar(quantas: number, duracaoMs: number): void {
    som.pararMontagem();
    const vaos = Math.min(quantas - 1, Math.round(duracaoMs / ENTRE_TECLAS));
    if (vaos < 1) return;
    const comeco = performance.now() + FOLGA_DAS_TECLAS;
    const quando = (k: number) => (k * duracaoMs) / vaos;
    const marcar = (primeira: number) => {
      for (let k = primeira; k <= Math.min(vaos, primeira + TECLAS_POR_VEZ - 1); k++) {
        motor.tocar(k === vaos ? 'barra' : `tecla${k % TECLAS.length}`, { emMs: comeco + quando(k) - performance.now() });
      }
    };
    marcar(0);
    for (let k = TECLAS_POR_VEZ; k <= vaos; k += TECLAS_POR_VEZ) montagem.push(setTimeout(marcar, quando(k), k));
  },
  /** A pessoa já joga, ou saiu: o teclado cala. */
  pararMontagem(): void {
    montagem.forEach(clearTimeout);
    montagem = [];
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
