/**
 * Os sons e a vibração do Truco (design 5.6 e 5.7; plano da Fase 5, etapa 11), todos originais e
 * sintetizados (Web Audio, 0 KB, offline), sobre o motor de src/core/som/ (decisão 15):
 *
 * - Sessão **`playback`** no iPhone, sempre (decisão 14: jogo de mesa barulhento; quem quer
 *   silêncio desliga o Som na Config). Mestre 0,8 (vários celulares juntos já somam volume). Teto
 *   de 48 vozes para os sons frequentes (os arremessos já têm o limite de 3 no ar).
 * - **Golpes sem escala** (percussão de mesa, não sino); os acordes em **Sol maior** (aceito, fim).
 * - O **Som** da Config ([18]): ligado; **sem arremessos** (os arremessos e as carinhas mudos, os
 *   efeitos continuam; a vibração do arremesso também sai); **desligado** (nada toca e nada vibra).
 * - Quando cada som toca (o ponto comum do relógio da sala, os cortes por atraso, quem ouve) é de
 *   roteiro.ts; o voo da carta, de Mesa.tsx; os arremessos, da CamadaDeArremessos. O PA das
 *   manilhas é mudo de propósito (um som contaria à mesa que você tem manilha).
 *
 * "Rel." do design (o volume percebido, com o fim da partida = 100) vira o pico de cada voz.
 */
import { SILENCIO, barramento, nota, sopro, tom, variar } from '../../core/som/blocos';
import { criarMotorDeSom, type Saida, type Voz } from '../../core/som/motor';
import type { Objeto } from './arremessos';
import type { ModoDoSom } from './preferencias';

export type NomeDoSom =
  // Só no meu celular: escolher carta (o "tic" de papel), a recusa (o "tuc"), a minha vez (o "toc"
  // de madeira) e sentar na mesa de arrumar (o "toc" de cadeira).
  | 'tic'
  | 'recusado'
  | 'suaVez'
  | 'cadeira'
  // Dar as cartas.
  | 'embaralhar'
  | 'dar'
  | 'vira'
  // A carta na mesa.
  | 'bater'
  | 'coberta'
  | 'tapa'
  | 'zap'
  | 'trombada'
  // A vaza e os tentos.
  | 'vaza'
  | 'melou'
  | 'giz'
  // Os gritos e as respostas.
  | 'truco'
  | 'seis'
  | 'nove'
  | 'doze'
  | 'aceito'
  | 'corro'
  // A mesa.
  | 'esperando'
  | 'sentou'
  | 'maoDeOnze'
  | 'maoDeFerro'
  | 'fimDaPartida'
  // Arremessos e carinhas ([16]).
  | 'woosh'
  | 'splat'
  | 'craque'
  | 'plim'
  | 'plaft'
  | 'mua'
  | 'pop';

/** O que o "Sem arremessos" cala ([16], [18]). */
export const SONS_DE_ARREMESSO: ReadonlySet<NomeDoSom> = new Set<NomeDoSom>(['woosh', 'splat', 'craque', 'plim', 'plaft', 'mua', 'pop']);

/** O barulhinho de cada objeto quando acerta a plaquinha ([16]); o ovo, "craque + splat". */
export const SOM_DO_ACERTO: Readonly<Record<Objeto, NomeDoSom>> = { tomate: 'splat', ovo: 'craque', flor: 'plim', chinelo: 'plaft', beijo: 'mua' };

/** Os sons frequentes (S0 e S1): só eles respeitam o teto de vozes. */
const FREQUENTES: ReadonlySet<NomeDoSom> = new Set<NomeDoSom>(['tic', 'recusado', 'suaVez', 'cadeira', 'embaralhar', 'dar', 'vira', 'bater', 'coberta', 'vaza', 'giz', ...SONS_DE_ARREMESSO]);

/* ------------------------------------------------------------------ Blocos do Truco (design 5.6) */

/** A carta na madeira: triângulo 150 → 90 Hz (60 ms) + ruído passa-baixa 900 Hz (25 ms). `k` engrossa. */
function baque(s: Saida, t: number, vol: number, k = 1, destino?: AudioNode): void {
  const f = variar(1, 0.04);
  tom(s, { t, dur: 0.06 * k, freq: 150 * f, freqFim: 90 * f, forma: 'triangle', vol, ataque: 0.002, destino });
  sopro(s, { t, dur: 0.025 * k, vol: vol * 0.7, ataque: 0.001, filtro: { tipo: 'lowpass', freq: 900 }, destino });
}

/** O "flick" do papel cartão: ruído passa-alta 2,5 kHz, 18 ms. */
function estalo(s: Saida, t: number, vol: number): void {
  sopro(s, { t, dur: 0.018, vol, ataque: 0.001, filtro: { tipo: 'highpass', freq: variar(2500, 0.05) } });
}

/** O "uooo" do boteco, sem voz: ruído por 3 passa-bandas que sobem, com tremolo de 6 Hz. */
function torcida(s: Saida, t: number, dur: number, vol: number): void {
  const { ac } = s;
  const fim = t + dur + 0.05;
  const tremolo = barramento(s, fim + 0.05);
  const lfo = ac.createOscillator();
  lfo.frequency.value = 6;
  const fundo = ac.createGain();
  fundo.gain.value = 0.3;
  lfo.connect(fundo);
  fundo.connect(tremolo.gain);
  tremolo.gain.value = 0.7;
  lfo.start(t);
  s.registrar(lfo, fim, [fundo]);
  for (const [freq, peso] of [
    [350, 1],
    [800, 0.7],
    [2400, 0.35],
  ] as const) {
    sopro(s, { t, dur, vol: vol * peso, ataque: dur * 0.35, filtro: { tipo: 'bandpass', freq: variar(freq, 0.05), freqFim: freq * 1.8, q: 2.5 }, destino: tremolo });
  }
}

/** O eco do zap e do DOZE!: atraso de 120 ms com retorno de 0,3. Devolve onde ligar o som que ecoa. */
function eco(s: Saida, fim: number): AudioNode {
  const { ac } = s;
  const entrada = barramento(s, fim);
  const atraso = ac.createDelay(1);
  atraso.delayTime.value = 0.12;
  const volta = ac.createGain();
  volta.gain.value = 0.3;
  entrada.connect(atraso);
  atraso.connect(volta);
  volta.connect(atraso);
  atraso.connect(s.saida);
  // A guarda muda desmonta o atraso junto com o barramento.
  const guarda = ac.createConstantSource();
  guarda.offset.value = 0;
  guarda.connect(volta);
  guarda.start();
  s.registrar(guarda, fim, [atraso, volta]);
  return entrada;
}

/** O golpe dos gritos: seno de 60 Hz caindo + caixa 1,8 kHz. `semitons` sobe nos aumentos. */
function golpe(s: Saida, t: number, vol: number, semitons: number, destino?: AudioNode): void {
  const k = 2 ** (semitons / 12);
  tom(s, { t, dur: 0.35, freq: 60 * k * 1.6, freqFim: 60 * k, vol, ataque: 0.003, destino });
  tom(s, { t, dur: 0.12, freq: 120 * k, freqFim: 70 * k, forma: 'triangle', vol: vol * 0.6, filtro: { tipo: 'lowpass', freq: 900 }, destino });
  sopro(s, { t, dur: 0.12, vol: vol * 0.55, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 1800 * k, q: 1.2 }, destino });
}

/** O sininho de balcão: seno com parciais, um "tim" e a cauda. */
function sininho(s: Saida, t: number, freq: number, vol: number, dur: number): void {
  tom(s, { t, dur, freq, vol, ataque: 0.002 });
  tom(s, { t, dur: dur * 0.6, freq: freq * 2.76, vol: vol * 0.25, ataque: 0.002 });
  tom(s, { t, dur: dur * 0.35, freq: freq * 5.4, vol: vol * 0.1, ataque: 0.001 });
}

/** Um acorde de Sol maior em dente-de-serra filtrado: o "pam!" de metais. */
function acordeDeSol(s: Saida, t: number, vol: number, dur: number): void {
  for (const semitons of [-14, -10, -7, -2]) {
    tom(s, { t, dur, freq: nota(semitons), forma: 'sawtooth', vol: vol * 0.32, ataque: 0.012, detune: semitons % 2 ? 4 : -3, filtro: { tipo: 'lowpass', freq: 2200, freqFim: 900 } });
  }
  tom(s, { t, dur: dur * 1.2, freq: nota(-14), vol: vol * 0.35, ataque: 0.01 });
}

/** Uma palma: três rajadinhas de ruído em 1,5 kHz. */
function palma(s: Saida, t: number, vol: number): void {
  const f = variar(1500, 0.15);
  for (const [atraso, peso] of [
    [0, 1],
    [0.008, 0.7],
    [0.017, 0.5],
  ] as const) {
    sopro(s, { t: t + atraso, dur: 0.03, vol: vol * peso, ataque: 0.001, filtro: { tipo: 'bandpass', freq: f, q: 0.9 } });
  }
}

/* ------------------------------------------------------------------ As vozes (design 5.6) */

const VOZES: Readonly<Record<NomeDoSom, Voz>> = {
  tic(s, t) {
    sopro(s, { t, dur: 0.012, vol: 0.12, ataque: 0.0005, filtro: { tipo: 'highpass', freq: variar(4200, 0.06) } });
    tom(s, { t, dur: 0.015, freq: variar(3000, 0.05), vol: 0.035, ataque: 0.0005 });
  },
  recusado(s, t) {
    const k = variar(1);
    tom(s, { t, dur: 0.05, freq: 330 * k, freqFim: 290 * k, forma: 'triangle', vol: 0.16, filtro: { tipo: 'lowpass', freq: 900 } });
  },
  suaVez(s, t) {
    // O bloco de madeira (o "toc" da sua vez), só no seu celular.
    tom(s, { t, dur: 0.03, freq: 1200, freqFim: 1100, forma: 'triangle', vol: 0.2, ataque: 0.001 });
    sopro(s, { t, dur: 0.012, vol: 0.06, ataque: 0.0005, filtro: { tipo: 'bandpass', freq: 2400, q: 2 } });
  },
  cadeira(s, t) {
    // O "toc" de cadeira de quem senta na mesa de arrumar ([2]).
    tom(s, { t, dur: 0.05, freq: variar(520, 0.05), freqFim: 430, forma: 'triangle', vol: 0.2, ataque: 0.001 });
    baque(s, t + 0.004, 0.12, 0.8);
  },

  embaralhar(s, t) {
    // 30 estalos acelerando (40 → 12 ms) e o "frrrr" da ponte.
    let em = t;
    for (let i = 0; i < 30; i++) {
      estalo(s, em, 0.06 + (i / 30) * 0.04);
      em += 0.04 - (i / 29) * 0.028;
    }
    sopro(s, { t: em, dur: 0.18, vol: 0.09, ataque: 0.02, filtro: { tipo: 'bandpass', freq: 2600, freqFim: 1400, q: 0.8 } });
  },
  dar(s, t) {
    // Um estalo por carta, 12 cartas, na ordem do jogo (o voo das costas anda junto, 60 ms).
    for (let i = 0; i < 12; i++) estalo(s, t + i * 0.06, variar(0.07, 0.05));
  },
  vira(s, t) {
    estalo(s, t, 0.08);
    baque(s, t + 0.02, 0.08);
  },

  bater(s, t) {
    baque(s, t, 0.32, variar(1, 0.04));
  },
  coberta(s, t) {
    sopro(s, { t, dur: 0.12, vol: 0.12, ataque: 0.03, filtro: { tipo: 'lowpass', freq: 900, freqFim: 400 } });
  },
  tapa(s, t) {
    baque(s, t, 0.4, 1.4);
    sopro(s, { t, dur: 0.06, vol: 0.18, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 1500, q: 0.8 } });
  },
  zap(s, t) {
    const ecoando = eco(s, t + 0.9);
    baque(s, t, 0.42, 1.4, ecoando);
    sopro(s, { t, dur: 0.07, vol: 0.2, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 1500, q: 0.8 }, destino: ecoando });
    tom(s, { t, dur: 0.4, freq: 55, vol: 0.32, ataque: 0.004 });
  },
  trombada(s, t) {
    VOZES.tapa(s, t);
    VOZES.tapa(s, t + 0.03);
  },

  vaza(s, t) {
    sopro(s, { t, dur: 0.2, vol: 0.13, ataque: 0.03, filtro: { tipo: 'bandpass', freq: 2000, freqFim: 800, q: 1 } });
    baque(s, t + 0.17, 0.12, 0.8);
  },
  melou(s, t) {
    baque(s, t, 0.26);
    baque(s, t + 0.12, 0.26);
  },
  giz(s, t) {
    const k = variar(1, 0.06);
    const { ac } = s;
    // Ruído passa-banda 3,5–5 kHz com modulação irregular (o giz arranhando).
    const fonte = ac.createBufferSource();
    fonte.buffer = s.ruido;
    fonte.loop = true;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.6;
    f.frequency.setValueAtTime(3500 * k, t);
    f.frequency.linearRampToValueAtTime(5000 * k, t + 0.03);
    f.frequency.linearRampToValueAtTime(4000 * k, t + 0.07);
    const g = ac.createGain();
    g.gain.setValueAtTime(SILENCIO, t);
    g.gain.linearRampToValueAtTime(0.11 * s.ganho, t + 0.006);
    g.gain.linearRampToValueAtTime(0.05 * s.ganho, t + 0.025);
    g.gain.linearRampToValueAtTime(0.1 * s.ganho, t + 0.045);
    g.gain.exponentialRampToValueAtTime(SILENCIO, t + 0.07);
    fonte.connect(f);
    f.connect(g);
    g.connect(s.saida);
    fonte.start(t, Math.random() * 0.8);
    s.registrar(fonte, t + 0.09, [f, g]);
  },

  truco(s, t) {
    golpe(s, t, 0.5, 0);
    torcida(s, t + 0.05, 0.7, 0.16);
  },
  seis(s, t) {
    golpe(s, t, 0.52, 3);
    torcida(s, t + 0.05, 0.8, 0.17);
  },
  nove(s, t) {
    golpe(s, t, 0.54, 6);
    torcida(s, t + 0.05, 0.95, 0.18);
  },
  doze(s, t) {
    const ecoando = eco(s, t + 1.6);
    golpe(s, t, 0.56, 9, ecoando);
    // O prato: ruído agudo que se abre e some.
    sopro(s, { t, dur: 0.7, vol: 0.12, ataque: 0.002, filtro: { tipo: 'highpass', freq: 6000 }, destino: ecoando });
    torcida(s, t + 0.05, 1.1, 0.19);
  },
  aceito(s, t) {
    acordeDeSol(s, t, 0.3, 0.3);
  },
  corro(s, t) {
    // O assobio descendo (sem risada: a graça é do arremesso) e o baque macio.
    sopro(s, { t, dur: 0.36, vol: 0.16, ataque: 0.03, filtro: { tipo: 'bandpass', freq: 2000, freqFim: 600, q: 9 } });
    tom(s, { t, dur: 0.34, freq: 1700, freqFim: 650, vol: 0.05, ataque: 0.03 });
    baque(s, t + 0.36, 0.18, 1.2);
  },

  esperando(s, t) {
    tom(s, { t, dur: 0.2, freq: nota(17), vol: 0.1, ataque: 0.02 });
    tom(s, { t: t + 0.19, dur: 0.22, freq: nota(14), vol: 0.1, ataque: 0.02 });
  },
  sentou(s, t) {
    sininho(s, t, 2600, 0.09, 0.3);
    sininho(s, t + 0.2, 2600, 0.08, 0.3);
  },
  maoDeOnze(s, t) {
    // O ambiente abafado e o coração lento: 8 batidas e para (5, regra 6).
    sopro(s, { t, dur: 6, vol: 0.05, ataque: 0.6, filtro: { tipo: 'lowpass', freq: 260 } });
    for (let i = 0; i < 8; i++) {
      const em = t + 0.25 + i * 0.72;
      tom(s, { t: em, dur: 0.13, freq: 62, freqFim: 46, vol: 0.32, ataque: 0.006 });
      tom(s, { t: em + 0.19, dur: 0.11, freq: 56, freqFim: 42, vol: 0.24, ataque: 0.006 });
    }
  },
  maoDeFerro(s, t) {
    // O gongo grave (82 Hz e parciais inarmônicos) e o silêncio.
    for (const [razao, peso, dur] of [
      [1, 1, 2],
      [2.76, 0.4, 1.4],
      [5.4, 0.18, 0.9],
      [8.93, 0.08, 0.5],
    ] as const) {
      tom(s, { t, dur, freq: 82 * razao, vol: 0.34 * peso, ataque: 0.004, detune: razao > 1 ? 7 : 0 });
    }
    sopro(s, { t, dur: 0.08, vol: 0.08, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 600, q: 0.8 } });
  },
  fimDaPartida(s, t) {
    // Palmas (três pessoas), dois compassos de batucada, o acorde final de Sol maior e a torcida.
    for (let pessoa = 0; pessoa < 3; pessoa++) {
      for (let i = 0; i < 6; i++) palma(s, t + pessoa * 0.07 + i * 0.27 + Math.random() * 0.03, 0.12);
    }
    const compasso = 0.5;
    for (let c = 0; c < 4; c++) {
      const em = t + 0.3 + c * compasso;
      tom(s, { t: em, dur: 0.25, freq: 72, freqFim: 55, vol: c % 2 ? 0.3 : 0.38, ataque: 0.004 });
      for (let k = 0; k < 4; k++) if (k !== 1) sopro(s, { t: em + k * (compasso / 4), dur: 0.03, vol: 0.06, ataque: 0.001, filtro: { tipo: 'highpass', freq: 3200 } });
    }
    acordeDeSol(s, t + 2.35, 0.36, 1.1);
    torcida(s, t + 2.35, 1.1, 0.2);
  },

  woosh(s, t) {
    sopro(s, { t, dur: 0.6, vol: 0.06, ataque: 0.35, filtro: { tipo: 'bandpass', freq: 500, freqFim: 1800, q: 1.4 } });
  },
  splat(s, t) {
    sopro(s, { t, dur: 0.16, vol: 0.18, ataque: 0.002, filtro: { tipo: 'lowpass', freq: 1200, freqFim: 300 } });
    tom(s, { t, dur: 0.1, freq: 140, freqFim: 70, vol: 0.14, ataque: 0.002 });
  },
  craque(s, t) {
    for (const atraso of [0, 0.018, 0.031]) sopro(s, { t: t + atraso, dur: 0.012, vol: 0.12, ataque: 0.0005, filtro: { tipo: 'highpass', freq: 3500 } });
    VOZES.splat(s, t + 0.06);
  },
  plim(s, t) {
    sininho(s, t, 1568, 0.07, 0.6);
    sininho(s, t + 0.09, 2349, 0.05, 0.5);
  },
  plaft(s, t) {
    sopro(s, { t, dur: 0.05, vol: 0.2, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 900, q: 0.7 } });
    baque(s, t + 0.005, 0.16, 1.1);
  },
  mua(s, t) {
    tom(s, { t, dur: 0.22, freq: 520, freqFim: 820, vol: 0.08, ataque: 0.04, filtro: { tipo: 'lowpass', freq: 1400 } });
    sopro(s, { t: t + 0.16, dur: 0.05, vol: 0.08, ataque: 0.002, filtro: { tipo: 'bandpass', freq: 2200, q: 1.2 } });
  },
  pop(s, t) {
    tom(s, { t, dur: 0.06, freq: 420, freqFim: 900, vol: 0.08, ataque: 0.002 });
  },
};

/* ------------------------------------------------------------------ O motor do Truco */

const motor = criarMotorDeSom<NomeDoSom>({
  sessao: 'playback',
  volume: 0.8,
  tetoDeVozes: 48,
  frequentes: FREQUENTES,
  vozes: VOZES,
  espacados: { recusado: 200 },
});

let modo: ModoDoSom = 'ligado';

/** Cria e destrava o áudio. Chamar dentro de um toque (o navegador só libera áudio num gesto). */
export function destravarSom(): void {
  motor.destravar();
}

/** Ao sair do Truco: fecha o áudio e devolve a sessão do iPhone ao normal. */
export function desligarSom(): void {
  motor.desligar();
}

/** O Som da Config: ligado, sem arremessos ou desligado (que também tira a vibração). */
export function definirModoDoSom(novo: ModoDoSom): void {
  modo = novo;
  motor.ligar(novo !== 'desligado');
  motor.ligarVibracao(novo !== 'desligado');
}

/** Toca um som (o "Sem arremessos" cala os dos arremessos e das carinhas). */
export function tocarSom(nome: NomeDoSom, pedido: { emMs?: number; volume?: number } = {}): void {
  if (modo !== 'ligado' && SONS_DE_ARREMESSO.has(nome)) return;
  motor.tocar(nome, pedido);
}

/**
 * Vibra (só Android; no iPhone a web não vibra), no máximo uma vez por evento e 60 ms entre duas.
 * `deArremesso`: a do arremesso que acerta você, que sai junto com o som dos arremessos (5.7).
 */
export function vibrar(padrao: number | readonly number[], deArremesso = false): void {
  if (deArremesso && modo !== 'ligado') return;
  motor.vibrar(padrao);
}

