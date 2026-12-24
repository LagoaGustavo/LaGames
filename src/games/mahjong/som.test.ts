import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENCONTRO_MS, som } from './som';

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
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
    return {
      connect() {}, disconnect() {}, start() {}, stop() {},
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
    som.escolher();
    expect(notas).toEqual([]);
  });

  it('escolher, presa, sem saída e rearranjar têm som; só o par vibra', () => {
    som.destravar();
    const quantas = [som.escolher, som.presa, som.semSaida, som.rearranjar].map((tocar) => {
      tocar();
      return ouvir().length;
    });
    expect(quantas).toEqual([2, 2, 2, 28]);
    expect(vibracoes).toEqual([]);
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
    expect(comEspera - ouvir()[0].em).toBe(ENCONTRO_MS);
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
