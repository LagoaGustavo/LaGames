/**
 * Os blocos das vozes (os mesmos do Sudoku e do Papelito: `tom`, `sopro`), para os jogos que usam o
 * motor de src/core/som/motor.ts. Cada bloco toca na `Saida` que a voz recebe e registra as fontes
 * (o motor desmonta os nós quando elas acabam e conta as vozes para o teto).
 */
import type { Saida } from './motor';

export const SILENCIO = 0.0001;

/** Envelope de volume: sobe até o pico no `ataque` e cai (exponencial) até o `fim`. Devolve o fim. */
export function envelope(p: AudioParam, t: number, pico: number, ataque: number, fim: number): number {
  const topo = t + Math.max(ataque, 0.0005);
  const final = Math.max(fim, topo + 0.005);
  p.setValueAtTime(SILENCIO, t);
  p.linearRampToValueAtTime(Math.max(pico, SILENCIO), topo);
  p.exponentialRampToValueAtTime(SILENCIO, final);
  return final;
}

export interface Filtro {
  tipo: BiquadFilterType;
  freq: number;
  /** A frequência desliza até esta (exponencial), até o fim do som. */
  freqFim?: number;
  q?: number;
}

export function filtro(ac: BaseAudioContext, f: Filtro, t: number, fim: number): BiquadFilterNode {
  const no = ac.createBiquadFilter();
  no.type = f.tipo;
  no.Q.value = f.q ?? 1;
  no.frequency.setValueAtTime(f.freq, t);
  if (f.freqFim !== undefined) no.frequency.exponentialRampToValueAtTime(f.freqFim, fim);
  return no;
}

export interface Tom {
  t: number;
  dur: number;
  freq: number;
  forma?: OscillatorType;
  vol: number;
  ataque?: number;
  freqFim?: number;
  /** Desafinação (cents). */
  detune?: number;
  filtro?: Filtro;
  /** Para onde vai (padrão: a saída da voz). */
  destino?: AudioNode;
}

/** Um oscilador com envelope (e filtro, se pedir). */
export function tom(s: Saida, o: Tom): void {
  const { ac } = s;
  const osc = ac.createOscillator();
  osc.type = o.forma ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, o.t);
  if (o.detune) osc.detune.value = o.detune;
  if (o.freqFim !== undefined) osc.frequency.exponentialRampToValueAtTime(o.freqFim, o.t + o.dur);
  const env = ac.createGain();
  const fim = envelope(env.gain, o.t, o.vol * s.ganho, o.ataque ?? 0.003, o.t + o.dur);
  const nos: AudioNode[] = [env];
  if (o.filtro) {
    const f = filtro(ac, o.filtro, o.t, fim);
    osc.connect(f);
    f.connect(env);
    nos.push(f);
  } else osc.connect(env);
  env.connect(o.destino ?? s.saida);
  osc.start(o.t);
  s.registrar(osc, fim + 0.02, nos);
}

export interface Sopro {
  t: number;
  dur: number;
  vol: number;
  ataque?: number;
  filtro: Filtro;
  destino?: AudioNode;
}

/** Ruído filtrado com envelope: papel, madeira, giz, palmas. */
export function sopro(s: Saida, o: Sopro): void {
  const { ac } = s;
  const fonte = ac.createBufferSource();
  fonte.buffer = s.ruido;
  fonte.loop = true;
  const g = ac.createGain();
  const fim = envelope(g.gain, o.t, o.vol * s.ganho, o.ataque ?? 0.002, o.t + o.dur);
  const f = filtro(ac, o.filtro, o.t, fim);
  fonte.connect(f);
  f.connect(g);
  g.connect(o.destino ?? s.saida);
  fonte.start(o.t, Math.random() * (s.ruido.duration - 0.1));
  s.registrar(fonte, fim + 0.02, [f, g]);
}

/**
 * Um nó que soma o que entra nele e o manda para a saída da voz, vivo até `fim` (o motor o
 * desmonta depois): o eco, o tremolo da torcida.
 */
export function barramento(s: Saida, fim: number): GainNode {
  const { ac } = s;
  const entrada = ac.createGain();
  entrada.connect(s.saida);
  // Uma fonte muda segura o barramento de pé até o fim (é ela que o motor registra).
  const guarda = ac.createConstantSource();
  guarda.offset.value = 0;
  guarda.connect(entrada);
  guarda.start();
  s.registrar(guarda, fim, [entrada]);
  return entrada;
}

/** Varia um valor em até ±`fracao` (o mesmo som não cansa). */
export function variar(valor: number, fracao = 0.04): number {
  return valor * (1 + (Math.random() * 2 - 1) * fracao);
}

/** Frequência a `semitons` do Lá 440. */
export function nota(semitons: number): number {
  return 440 * 2 ** (semitons / 12);
}
