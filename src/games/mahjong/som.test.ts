import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEMPOS } from './componentes/tempos';
import { som } from './som';

/** O que foi marcado para tocar: a nota de cada oscilador e quando (ms desde o começo). */
let notas: { freq: number; em: number }[] = [];
let vibracoes: unknown[] = [];

/** Um AudioContext que só anota. O relógio dele é o dos timers de mentira. */
class AudioDeMentira {
  state = 'running';
  sampleRate = 8000;
  destination = {};
  private inicio = performance.now();
  get currentTime() {
    return (performance.now() - this.inicio) / 1000;
  }
  private no(extra: object = {}) {
    const { inicio } = this;
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
    return {
      connect() {}, disconnect() {}, start() {}, onended: () => undefined,
      // Avisa que acabou: é assim que o motor sabe quantas vozes soam.
      stop: function (this: { onended(): void }, fim: number) {
        setTimeout(() => this.onended(), fim * 1000 - (performance.now() - inicio));
      },
      gain: param(), frequency: param(), detune: param(), Q: param(),
      threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(),
      ...extra,
    };
  }
  createGain = () => this.no();
  createDynamicsCompressor = () => this.no();
  createBiquadFilter = () => this.no();
  createBufferSource = () => this.no();
  createBuffer = (_: number, amostras: number) => ({ duration: amostras / 8000, getChannelData: () => new Float32Array(amostras) });
  createOscillator() {
    let freq = 0;
    const frequency = { setValueAtTime: (v: number) => (freq = v), exponentialRampToValueAtTime() {} };
    return this.no({ frequency, start: (t: number) => void notas.push({ freq, em: Math.round(t * 1000) }) });
  }
  addEventListener() {}
  close = async () => undefined;
}

/** As notas marcadas, da mais cedo para a mais tarde, e esquece. */
const ouvir = () => notas.splice(0).sort((a, b) => a.em - b.em);

// Um relógio só para todos: o motor lembra de um teste para o outro quando vibrou.
beforeAll(() => void vi.useFakeTimers());
afterAll(() => void vi.useRealTimers());

beforeEach(() => {
  notas = [];
  vibracoes = [];
  vi.stubGlobal('window', { AudioContext: AudioDeMentira });
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('navigator', { vibrate: (padrao: unknown) => vibracoes.push(padrao) });
  som.ligar(true);
  som.ligarVibracao(true);
  vi.advanceTimersByTime(1000); // longe da vibração do teste anterior
});

afterEach(() => {
  som.desligar();
  vi.unstubAllGlobals();
});

describe('som', () => {
  it('sem destravar, ou desligado, nada toca e nada quebra', () => {
    som.par(3);
    som.folheto([10], 20);
    vi.advanceTimersByTime(100);
    expect(notas).toEqual([]);
    som.destravar();
    som.ligar(false);
    som.pegar();
    som.montar(48, 900);
    vi.advanceTimersByTime(1000);
    expect(notas).toEqual([]);
  });

  it('pegar, devolver, presa, cheio e rearranjar têm som, um diferente do outro; só o par vibra', () => {
    som.destravar();
    const tocadas = [som.pegar, som.devolver, som.presa, som.cheio, som.rearranjar].map((tocar) => {
      tocar();
      return ouvir();
    });
    expect(tocadas.map((n) => n.length)).toEqual([2, 2, 2, 4, 28]);
    expect(new Set(tocadas.map(([primeira]) => primeira.freq)).size).toBe(5);
    expect(vibracoes).toEqual([]);
  });

  it('a montagem é um teclado: uma tecla a cada uns 35 ms, até o fim, e nunca a mesma nota duas vezes seguidas', () => {
    som.destravar();
    som.montar(72, 910);
    vi.advanceTimersByTime(2000);
    const teclas = ouvir();
    expect(teclas).toHaveLength(27);
    const vaos = teclas.slice(1).map((n, k) => n.em - teclas[k].em);
    expect(Math.min(...vaos)).toBeGreaterThanOrEqual(34);
    expect(Math.max(...vaos)).toBeLessThanOrEqual(36);
    expect(teclas.every((n, k) => !k || n.freq !== teclas[k - 1].freq)).toBe(true);
    // A última é a barra de espaço, a mais grave.
    expect(teclas[26].freq).toBe(Math.min(...teclas.map((n) => n.freq)));
  });

  it('a montagem não passa de uma tecla por peça, e mesa de uma peça só não digita', () => {
    som.destravar();
    som.montar(4, 910);
    vi.advanceTimersByTime(1000);
    expect(ouvir()).toHaveLength(4);
    som.montar(1, 910);
    vi.advanceTimersByTime(1000);
    expect(ouvir()).toEqual([]);
  });

  it('parar a montagem, sair ou começar outra cala as teclas que faltavam', () => {
    som.destravar();
    for (const calar of [som.pararMontagem, () => som.montar(1, 0)]) {
      som.montar(72, 1400);
      vi.advanceTimersByTime(300);
      expect(ouvir().length).toBeLessThanOrEqual(12);
      calar();
      vi.advanceTimersByTime(2000);
      expect(ouvir()).toEqual([]);
    }
    som.montar(72, 1400);
    ouvir();
    som.desligar();
    vi.advanceTimersByTime(2000);
    expect(ouvir()).toEqual([]);
  });

  it('a nota do par sobe um semitom por par, até o último da maior mesa', () => {
    som.destravar();
    const subida = Array.from({ length: 36 }, (_, k) => {
      som.par(k);
      const tocadas = ouvir();
      expect(tocadas.every((n) => Math.abs(n.em - tocadas[0].em) < 2)).toBe(true);
      return tocadas[0].freq;
    });
    for (let k = 1; k < 36; k++) expect(subida[k] / subida[k - 1]).toBeCloseTo(2 ** (1 / 12));
    som.par(99);
    expect(ouvir()[0].freq).toBe(subida[35]);
  });

  it('a batida do par espera as peças se encontrarem, e a vibração é na hora', () => {
    som.destravar();
    som.par(0);
    const comEspera = ouvir()[0].em;
    som.par(0, 0);
    expect(comEspera - ouvir()[0].em).toBe(TEMPOS.batida);
    expect(vibracoes).toEqual([12]); // a segunda veio em cima da primeira
  });

  it('o folheto: um toque por carimbo, na hora de cada um, e o acorde no fim', () => {
    som.destravar();
    som.folheto([100, 130, 200], 500);
    expect(vibracoes).toEqual([[20, 60, 40]]);
    const quantas = [99, 1, 30, 70, 299, 1].map((ms) => {
      vi.advanceTimersByTime(ms);
      return ouvir().length;
    });
    expect(quantas).toEqual([0, 2, 2, 2, 0, 6]);
    som.pular(); // a festa já acabou
    expect(ouvir()).toEqual([]);
  });

  it('pular cala o que falta e toca o acorde uma vez só; sair cala tudo', () => {
    som.destravar();
    som.folheto([100, 200, 300], 500);
    vi.advanceTimersByTime(150);
    ouvir();
    som.pular();
    expect(ouvir()).toHaveLength(6);
    som.pular();
    vi.advanceTimersByTime(1000);
    expect(ouvir()).toEqual([]);

    som.folheto([100], 200);
    som.desligar();
    vi.advanceTimersByTime(1000);
    expect(ouvir()).toEqual([]);
  });

  it('com a vibração desligada, não vibra', () => {
    som.ligarVibracao(false);
    som.par(0);
    som.folheto([], 0);
    expect(vibracoes).toEqual([]);
  });
});
