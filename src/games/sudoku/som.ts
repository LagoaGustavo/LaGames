/**
 * Sons e vibração do Sudoku (docs/jogos/sudoku-design.md, 5.6 e 5.7).
 *
 * Motor copiado do Papelito (src/games/papelito/som.ts, decisão 12.16), no mínimo:
 * - UM AudioContext, criado no primeiro toque (destravarSom); se fechar ou emperrar (iPhone
 *   depois de uma ligação), um toque seguinte o troca por outro.
 * - Suspenso quando o app sai da tela; retomado ao voltar (ou no próximo toque).
 * - Sessão 'ambient' no iPhone (12.15): mistura com a música de outro app e obedece à chave
 *   de silêncio.
 * - Cadeia: vozes → mestre (0,7) → compressor suave → alto-falante.
 * - Todas as notas na pentatônica maior de Ré, de Ré5 a Ré7: sinos que se sobrepõem não brigam.
 * - Rajada: o mesmo som pedido há menos de 60 ms toca a 60%. Teto: com muitas vozes soando,
 *   sons S1 novos são descartados (S2 e S3 nunca).
 * - Som é enfeite: nenhuma função daqui lança erro para o jogo.
 */

/* ------------------------------------------------------------------ Tipos públicos */

export type NomeDoSom =
  | 'lapis' // colocar número
  | 'nota' // anotar
  | 'notaSai' // tirar anotação
  | 'borracha' // apagar número
  | 'borrachaNotas' // apagar só anotações
  | 'desfazer'
  | 'refazer'
  | 'conflito' // no lugar do lapis
  | 'bloqueado' // pista, tecla esgotada
  | 'lapiseiraLiga'
  | 'lapiseiraDesliga'
  | 'pincel' // foco do número ligado (opcoes.digito)
  | 'unidade' // opcoes.degrau (0–9, a escada da folha)
  | 'digito' // opcoes.digito
  | 'dica' // opcoes.degrau (1–3)
  | 'aviso' // há algo errado
  | 'tudoCerto'
  | 'preencher'
  | 'folhaNova'
  | 'vitoria'
  | 'recorde';

export interface OpcoesDoSom {
  digito?: number;
  degrau?: number;
  /** Tocar daqui a tanto (ms), no relógio do áudio. */
  emMs?: number;
}

/* ------------------------------------------------------------------ Constantes */

const VOLUME_MESTRE = 0.7;
const SILENCIO = 0.0001;
const FOLGA_S = 0.01;
const ESPERA_DO_DESTRAVAR_MS = 500;
const EMPERRADO_DEPOIS_DE_MS = 2000;
const MAXIMO_DE_FALHAS_AO_CRIAR = 3;
/** O mesmo som pedido antes disto toca mais baixo (ms). */
const RAJADA_MS = 60;
const VOLUME_NA_RAJADA = 0.6;
/** Com mais fontes que isto soando, sons S1 novos não tocam. */
const TETO_DE_VOZES = 60;
/** O "tuc" de bloqueado no máximo uma vez a cada (ms). */
const BLOQUEADO_A_CADA_MS = 200;
/** Entre duas vibrações (ms). */
const VIBRAR_A_CADA_MS = 60;

/** Os sons frequentes (S1): só eles respeitam o teto de vozes. */
const S1: ReadonlySet<NomeDoSom> = new Set<NomeDoSom>([
  'lapis',
  'nota',
  'notaSai',
  'borracha',
  'borrachaNotas',
  'desfazer',
  'refazer',
  'conflito',
  'bloqueado',
  'lapiseiraLiga',
  'lapiseiraDesliga',
  'pincel',
]);

/* ------------------------------------------------------------------ Estado do módulo */

interface Motor {
  ac: AudioContext;
  mestre: GainNode;
  ruido: AudioBuffer;
}

interface Retomada {
  ac: AudioContext;
  promessa: Promise<void>;
  desde: number;
  ultimo: number;
}

let motor: Motor | null = null;
let falhasAoCriar = 0;
let retomada: Retomada | null = null;
let ligado = true;
let vibracaoLigada = true;
let ultimaVibracao = -Infinity;
/** Fontes soando agora (para o teto). */
let soando = 0;
const ultimoPedido = new Map<NomeDoSom, number>();

/* ------------------------------------------------------------------ API: som */

/** Cria o contexto (se ainda não existe) e o destrava. Chamar DENTRO de um toque. Idempotente. */
export function destravarSom(): void {
  if (falhasAoCriar >= MAXIMO_DE_FALHAS_AO_CRIAR) return;
  try {
    aplicarSessaoDeAudio();
    if (motor && semVolta(motor.ac)) descartarMotor();
    if (!motor) motor = criarMotor();
    if (!motor) return;
    const { ac } = motor;
    if (ac.state === 'running') {
      retomada = null;
      return;
    }
    const agora = performance.now();
    cutucar(ac);
    const promessa = Promise.resolve(ac.resume());
    promessa.catch(() => undefined);
    retomada = { ac, promessa, desde: retomada?.ac === ac ? retomada.desde : agora, ultimo: agora };
  } catch {
    /* som é enfeite */
  }
}

/** Ao sair do jogo: fecha o áudio e devolve a sessão do iPhone ao normal. */
export function desligarSom(): void {
  if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  descartarMotor();
  ultimoPedido.clear();
  const sessao = sessaoDeAudio();
  try {
    if (sessao && sessao.type !== 'auto') sessao.type = 'auto';
  } catch {
    /* segue */
  }
}

/** A chave "Som" da Config. */
export function definirSom(ligar: boolean): void {
  ligado = ligar;
  aplicarSessaoDeAudio();
  if (!motor) return;
  try {
    const ganho = motor.mestre.gain;
    const agora = motor.ac.currentTime;
    ganho.cancelScheduledValues(agora);
    ganho.setValueAtTime(ganho.value, agora);
    ganho.setTargetAtTime(ligado ? VOLUME_MESTRE : 0, agora, 0.015);
  } catch {
    /* tenta de novo na próxima */
  }
}

/** Toca um som (no-op se desligado, sem contexto, no teto ou bloqueado de novo cedo demais). */
export function tocar(nome: NomeDoSom, opcoes: OpcoesDoSom = {}): void {
  const m = motor;
  if (!m || !ligado) return;
  const agora = performance.now();
  const anterior = ultimoPedido.get(nome) ?? -Infinity;
  const atraso = opcoes.emMs ?? 0;
  if (nome === 'bloqueado' && agora - anterior < BLOQUEADO_A_CADA_MS) return;
  if (S1.has(nome) && soando > TETO_DE_VOZES) return;
  // Sons agendados juntos (a escada, o arpejo) não contam como rajada.
  const ganho = atraso === 0 && agora - anterior < RAJADA_MS ? VOLUME_NA_RAJADA : 1;
  if (atraso === 0) ultimoPedido.set(nome, agora);
  const voz = VOZES[nome];
  if (m.ac.state === 'running') return tocarJa(m, voz, ganho, opcoes, atraso);
  const r = retomada;
  if (!r || r.ac !== m.ac || agora - r.ultimo > ESPERA_DO_DESTRAVAR_MS) return;
  r.promessa.then(
    () => {
      const passou = performance.now() - agora;
      if (passou <= ESPERA_DO_DESTRAVAR_MS && motor === m && ligado && m.ac.state === 'running') {
        tocarJa(m, voz, ganho, opcoes, Math.max(0, atraso - passou));
      }
    },
    () => undefined,
  );
}

function tocarJa(m: Motor, voz: Voz, ganho: number, opcoes: OpcoesDoSom, atrasoMs: number): void {
  try {
    voz({ ac: m.ac, saida: m.mestre, ruido: m.ruido, ganho }, m.ac.currentTime + FOLGA_S + atrasoMs / 1000, opcoes);
  } catch {
    /* som é enfeite */
  }
}

/* ------------------------------------------------------------------ API: vibração */

/** Vibra (só onde existe navigator.vibrate; no iPhone a web não vibra). 60 ms entre vibrações. */
export function vibrar(padrao: number | number[]): void {
  if (!vibracaoLigada || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const agora = performance.now();
  if (agora - ultimaVibracao < VIBRAR_A_CADA_MS) return;
  ultimaVibracao = agora;
  try {
    navigator.vibrate(padrao);
  } catch {
    /* sem vibração */
  }
}

export function definirVibracao(ligada: boolean): void {
  vibracaoLigada = ligada;
}

/** Existe vibração neste aparelho (a opção só aparece onde existe). */
export const temVibracao = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

/* ------------------------------------------------------------------ Contexto */

function criarMotor(): Motor | null {
  const janela =
    typeof window === 'undefined'
      ? undefined
      : (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext });
  const Construtor = janela?.AudioContext ?? janela?.webkitAudioContext;
  if (!Construtor) {
    falhasAoCriar = MAXIMO_DE_FALHAS_AO_CRIAR;
    return null;
  }
  let ac: AudioContext;
  try {
    ac = new Construtor({ latencyHint: 'interactive' });
  } catch {
    try {
      ac = new Construtor();
    } catch {
      falhasAoCriar++;
      return null;
    }
  }
  try {
    // Só segura os picos; não "levanta" os sons baixos (5.6).
    const compressor = ac.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;

    const mestre = ac.createGain();
    mestre.gain.value = ligado ? VOLUME_MESTRE : 0;
    mestre.connect(compressor);
    compressor.connect(ac.destination);

    ac.addEventListener('statechange', () => {
      if (ac.state === 'running' && retomada?.ac === ac) retomada = null;
    });
    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    falhasAoCriar = 0;
    soando = 0;
    return { ac, mestre, ruido: criarRuido(ac) };
  } catch {
    falhasAoCriar++;
    fechar(ac);
    return null;
  }
}

function semVolta(ac: AudioContext): boolean {
  if (ac.state === 'closed') return true;
  if (ac.state === 'running' || !retomada || retomada.ac !== ac) return false;
  return performance.now() - retomada.desde > EMPERRADO_DEPOIS_DE_MS;
}

function descartarMotor(): void {
  const velho = motor;
  motor = null;
  retomada = null;
  soando = 0;
  if (!velho) return;
  try {
    velho.mestre.disconnect();
  } catch {
    /* já solto */
  }
  fechar(velho.ac);
}

function fechar(ac: AudioContext): void {
  try {
    if (ac.state !== 'closed') ac.close().catch(() => undefined);
  } catch {
    /* já fechado */
  }
}

/** Saiu da tela: suspende (nada toca escondido). Voltou: tenta retomar (ou o próximo toque). */
function aoMudarVisibilidade(): void {
  const m = motor;
  if (!m) return;
  try {
    if (document.visibilityState === 'hidden') {
      if (m.ac.state !== 'running') return;
      m.ac.suspend().then(aoMudarVisibilidade, () => undefined);
    } else if (m.ac.state !== 'running' && m.ac.state !== 'closed') {
      m.ac.resume().catch(() => undefined);
    }
  } catch {
    /* fica para o próximo toque */
  }
}

/** Buffer mudo de 1 amostra: em iPhones antigos é o que destrava o áudio. */
function cutucar(ac: AudioContext): void {
  const fonte = ac.createBufferSource();
  fonte.buffer = ac.createBuffer(1, 1, ac.sampleRate);
  fonte.connect(ac.destination);
  fonte.onended = () => fonte.disconnect();
  fonte.start(0);
}

/** Audio Session API (Safari 16.4+), ainda fora do lib.dom. */
interface SessaoDeAudio {
  type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
}

function sessaoDeAudio(): SessaoDeAudio | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { audioSession?: SessaoDeAudio }).audioSession;
}

/** 'ambient': toca junto com a música de outro app e fica mudo na chave de silêncio. */
function aplicarSessaoDeAudio(): void {
  const sessao = sessaoDeAudio();
  if (!sessao) return;
  const tipo = ligado ? 'ambient' : 'auto';
  try {
    if (sessao.type !== tipo) sessao.type = tipo;
  } catch {
    /* segue com o padrão */
  }
}

function criarRuido(ac: BaseAudioContext): AudioBuffer {
  const amostras = Math.floor(ac.sampleRate * 1);
  const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < amostras; i++) dados[i] = Math.random() * 2 - 1;
  return buffer;
}

/* ------------------------------------------------------------------ Blocos */

interface Mesa {
  ac: BaseAudioContext;
  saida: AudioNode;
  ruido: AudioBuffer;
  /** Multiplica o volume de tudo (rajada). */
  ganho: number;
}

type Voz = (mesa: Mesa, t: number, opcoes: OpcoesDoSom) => void;

/** Agenda o fim da fonte e desmonta os nós quando ela acabar. */
function registrar(fonte: AudioScheduledSourceNode, fim: number, nos: AudioNode[]): void {
  fonte.stop(fim);
  soando++;
  fonte.onended = () => {
    soando = Math.max(0, soando - 1);
    for (const no of [fonte, ...nos]) {
      try {
        no.disconnect();
      } catch {
        /* já solto */
      }
    }
  };
}

function envelope(p: AudioParam, t: number, pico: number, ataque: number, fim: number): number {
  const topo = t + Math.max(ataque, 0.0005);
  const final = Math.max(fim, topo + 0.005);
  p.setValueAtTime(SILENCIO, t);
  p.linearRampToValueAtTime(Math.max(pico, SILENCIO), topo);
  p.exponentialRampToValueAtTime(SILENCIO, final);
  return final;
}

interface Filtro {
  tipo: BiquadFilterType;
  freq: number;
  freqFim?: number;
  q?: number;
}

function filtro(ac: BaseAudioContext, f: Filtro, t: number, fim: number): BiquadFilterNode {
  const no = ac.createBiquadFilter();
  no.type = f.tipo;
  no.Q.value = f.q ?? 1;
  no.frequency.setValueAtTime(f.freq, t);
  if (f.freqFim !== undefined) no.frequency.exponentialRampToValueAtTime(f.freqFim, fim);
  return no;
}

interface Tom {
  t: number;
  dur: number;
  freq: number;
  forma?: OscillatorType;
  vol: number;
  ataque?: number;
  freqFim?: number;
  /** Desafinação (cents): a cauda "respira". */
  detune?: number;
  filtro?: Filtro;
}

function tom(mesa: Mesa, o: Tom): void {
  const { ac } = mesa;
  const osc = ac.createOscillator();
  osc.type = o.forma ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, o.t);
  if (o.detune) osc.detune.value = o.detune;
  if (o.freqFim !== undefined) osc.frequency.exponentialRampToValueAtTime(o.freqFim, o.t + o.dur);
  const env = ac.createGain();
  const fim = envelope(env.gain, o.t, o.vol * mesa.ganho, o.ataque ?? 0.003, o.t + o.dur);
  const nos: AudioNode[] = [env];
  if (o.filtro) {
    const f = filtro(ac, o.filtro, o.t, fim);
    osc.connect(f);
    f.connect(env);
    nos.push(f);
  } else osc.connect(env);
  env.connect(mesa.saida);
  osc.start(o.t);
  registrar(osc, fim + 0.02, nos);
}

interface Sopro {
  t: number;
  dur: number;
  vol: number;
  ataque?: number;
  filtro: Filtro;
}

/** Ruído filtrado com envelope: papel, grafite, borracha. */
function sopro(mesa: Mesa, o: Sopro): void {
  const { ac } = mesa;
  const fonte = ac.createBufferSource();
  fonte.buffer = mesa.ruido;
  fonte.loop = true;
  const g = ac.createGain();
  const fim = envelope(g.gain, o.t, o.vol * mesa.ganho, o.ataque ?? 0.002, o.t + o.dur);
  const f = filtro(ac, o.filtro, o.t, fim);
  fonte.connect(f);
  f.connect(g);
  g.connect(mesa.saida);
  fonte.start(o.t, Math.random() * (mesa.ruido.duration - 0.1));
  registrar(fonte, fim + 0.02, [f, g]);
}

/** Taça ou sino de mesa: seno com oitava (12%) e 3ª harmônica (5%), mais um "tim" no golpe. */
function sininho(mesa: Mesa, t: number, freq: number, vol: number, dur: number, detune = 0): void {
  tom(mesa, { t, dur, freq, vol, ataque: 0.004, detune });
  tom(mesa, { t, dur: dur * 0.6, freq: freq * 2, vol: vol * 0.12, ataque: 0.003 });
  tom(mesa, { t, dur: dur * 0.4, freq: freq * 3, vol: vol * 0.05, ataque: 0.002 });
  sopro(mesa, { t, dur: 0.018, vol: vol * 0.12, ataque: 0.001, filtro: { tipo: 'highpass', freq: 6000 } });
}

/** O grafite no papel: ruído passa-banda varrendo. */
function risco(mesa: Mesa, t: number, dur: number, de: number, ate: number, vol: number): void {
  sopro(mesa, { t, dur, vol, ataque: 0.004, filtro: { tipo: 'bandpass', freq: de, freqFim: ate, q: 1.3 } });
}

/** Grave macio: seno que desce, triângulo filtrado (o que o celular toca) e um "nó de dedo". */
function tum(mesa: Mesa, t: number, freq: number, vol: number): void {
  tom(mesa, { t, dur: 0.16, freq, freqFim: freq * 0.88, vol, ataque: 0.004 });
  tom(mesa, { t, dur: 0.12, freq: freq * 2, freqFim: freq * 1.76, forma: 'triangle', vol: vol * 0.6, filtro: { tipo: 'lowpass', freq: 1200 } });
  sopro(mesa, { t, dur: 0.02, vol: vol * 0.35, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 700 } });
}

/** Frequência em semitons a partir do Lá 440 (5 = Ré5, 17 = Ré6, 29 = Ré7). */
function nota(semitons: number): number {
  return 440 * 2 ** (semitons / 12);
}

function variar(valor: number, fracao = 0.04): number {
  return valor * (1 + (Math.random() * 2 - 1) * fracao);
}

/** A escada da folha: Ré5 … Si6 (5.6). */
export const ESCADA = [5, 7, 9, 12, 14, 17, 19, 21, 24, 26] as const;
/** A voz de cada número: 1 → Ré5 … 9 → Lá6. */
const VOZ_DO_DIGITO = [5, 5, 7, 9, 12, 14, 17, 19, 21, 24] as const;
const RE5 = nota(5);
const FA5 = nota(9);
const LA5 = nota(12);
const RE6 = nota(17);
const FA6 = nota(21);
const SI6 = nota(26);
const RE7 = nota(29);

/* ------------------------------------------------------------------ As vozes */

function lapis(mesa: Mesa, t: number): void {
  const k = variar(1);
  risco(mesa, t, 0.05, 3000 * k, 2000 * k, 0.2);
  tom(mesa, { t, dur: 0.05, freq: 820 * k, freqFim: 680 * k, forma: 'triangle', vol: 0.22, ataque: 0.002 });
  tom(mesa, { t, dur: 0.03, freq: 2450 * k, vol: 0.05, ataque: 0.002 });
}

function anotacao(mesa: Mesa, t: number, sai: boolean): void {
  const k = variar(sai ? 0.8 : 1);
  const v = sai ? 0.75 : 1;
  sopro(mesa, { t, dur: 0.02, vol: 0.09 * v, ataque: 0.001, filtro: { tipo: 'bandpass', freq: 4200 * k, q: 2 } });
  tom(mesa, { t, dur: 0.02, freq: 2600 * k, freqFim: 2300 * k, vol: 0.07 * v, ataque: 0.001 });
}

function borracha(mesa: Mesa, t: number, idaEVolta: boolean): void {
  const k = variar(1);
  sopro(mesa, { t, dur: 0.045, vol: 0.13, ataque: 0.01, filtro: { tipo: 'bandpass', freq: 1700 * k, freqFim: 2600 * k, q: 1.1 } });
  if (idaEVolta) sopro(mesa, { t: t + 0.055, dur: 0.05, vol: 0.11, ataque: 0.01, filtro: { tipo: 'bandpass', freq: 2600 * k, freqFim: 1700 * k, q: 1.1 } });
}

function folhaVoltando(mesa: Mesa, t: number, refazer: boolean): void {
  const k = variar(1);
  const [de, ate] = refazer ? [1300, 3200] : [3200, 1300];
  const tique = (em: number) => tom(mesa, { t: em, dur: 0.015, freq: 1900 * k, vol: 0.07, ataque: 0.001 });
  if (refazer) tique(t);
  sopro(mesa, { t: refazer ? t + 0.02 : t, dur: 0.08, vol: 0.09, ataque: 0.015, filtro: { tipo: 'bandpass', freq: de * k, freqFim: ate * k, q: 1 } });
  if (!refazer) tique(t + 0.08);
}

function conflito(mesa: Mesa, t: number): void {
  risco(mesa, t, 0.05, 2800, 1900, 0.16);
  tum(mesa, t, 220, 0.34);
}

function bloqueado(mesa: Mesa, t: number): void {
  const k = variar(1);
  tom(mesa, { t, dur: 0.05, freq: 330 * k, freqFim: 290 * k, forma: 'triangle', vol: 0.18, filtro: { tipo: 'lowpass', freq: 900 } });
}

function clique(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.008, vol: 0.14, ataque: 0.0005, filtro: { tipo: 'highpass', freq: 3000 } });
  tom(mesa, { t, dur: 0.012, freq: 3200, vol: 0.04, ataque: 0.0005 });
}

function pincel(mesa: Mesa, t: number, o: OpcoesDoSom): void {
  sopro(mesa, { t, dur: 0.25, vol: 0.05, ataque: 0.06, filtro: { tipo: 'lowpass', freq: 1400 } });
  sininho(mesa, t + 0.02, nota(VOZ_DO_DIGITO[o.digito ?? 1] ?? 5), 0.04, 0.25);
}

function unidade(mesa: Mesa, t: number, o: OpcoesDoSom): void {
  const degrau = Math.max(0, Math.min(9, o.degrau ?? 0));
  sininho(mesa, t, nota(ESCADA[degrau]), 0.2, 0.7);
}

function digito(mesa: Mesa, t: number, o: OpcoesDoSom): void {
  const f = nota(VOZ_DO_DIGITO[o.digito ?? 1] ?? 5);
  sininho(mesa, t, f, 0.16, 0.65);
  sininho(mesa, t + 0.04, f * 2, 0.08, 0.6);
}

function dica(mesa: Mesa, t: number, o: OpcoesDoSom): void {
  const degrau = o.degrau ?? 1;
  tom(mesa, { t, dur: 0.5, freq: LA5, vol: 0.1, ataque: 0.03 });
  if (degrau >= 2) tom(mesa, { t: t + 0.08, dur: 0.55, freq: RE6, vol: 0.08, ataque: 0.03 });
  if (degrau >= 3) tom(mesa, { t: t + 0.16, dur: 0.55, freq: FA6, vol: 0.07, ataque: 0.03 });
}

function aviso(mesa: Mesa, t: number): void {
  tum(mesa, t, 196, 0.26);
  tum(mesa, t + 0.15, 165, 0.24);
}

function tudoCerto(mesa: Mesa, t: number): void {
  sininho(mesa, t, LA5, 0.12, 0.45);
  sininho(mesa, t + 0.12, RE6, 0.12, 0.45);
}

function preencher(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.3, vol: 0.035, ataque: 0.03, filtro: { tipo: 'bandpass', freq: 2200, q: 0.8 } });
  for (let i = 0; i < 8; i++) anotacao(mesa, t + i * 0.035, false);
}

function folhaNova(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.2, vol: 0.08, ataque: 0.08, filtro: { tipo: 'bandpass', freq: 900, freqFim: 2400, q: 0.9 } });
  sopro(mesa, { t: t + 0.22, dur: 0.06, vol: 0.09, ataque: 0.002, filtro: { tipo: 'lowpass', freq: 700 } });
  tom(mesa, { t: t + 0.22, dur: 0.06, freq: 300, freqFim: 250, forma: 'triangle', vol: 0.08 });
}

/** Arpejo (0–0,36 s), o sino (0,5 s, cauda de ~2,8 s) e o risco do visto (0,88 s). */
function vitoria(mesa: Mesa, t: number): void {
  [RE5, FA5, LA5, RE6].forEach((f, i) => sininho(mesa, t + i * 0.12, f, 0.15, 0.6));
  const sino = t + 0.5;
  sininho(mesa, sino, RE6, 0.22, 2.8);
  tom(mesa, { t: sino, dur: 2.6, freq: RE6, vol: 0.12, ataque: 0.004, detune: 4 });
  tom(mesa, { t: sino, dur: 2.2, freq: RE5, vol: 0.12, ataque: 0.006 });
  tom(mesa, { t: sino, dur: 1.8, freq: LA5, vol: 0.08, ataque: 0.006 });
  risco(mesa, t + 0.88, 0.06, 2400, 3400, 0.1);
  risco(mesa, t + 0.95, 0.13, 3400, 1800, 0.12);
}

function recorde(mesa: Mesa, t: number): void {
  sininho(mesa, t, SI6, 0.1, 0.9);
  sininho(mesa, t + 0.12, RE7, 0.1, 0.9);
}

const VOZES: Record<NomeDoSom, Voz> = {
  lapis,
  nota: (m, t) => anotacao(m, t, false),
  notaSai: (m, t) => anotacao(m, t, true),
  borracha: (m, t) => borracha(m, t, true),
  borrachaNotas: (m, t) => borracha(m, t, false),
  desfazer: (m, t) => folhaVoltando(m, t, false),
  refazer: (m, t) => folhaVoltando(m, t, true),
  conflito,
  bloqueado,
  lapiseiraLiga: (m, t) => {
    clique(m, t);
    clique(m, t + 0.06);
  },
  lapiseiraDesliga: clique,
  pincel,
  unidade,
  digito,
  dica,
  aviso,
  tudoCerto,
  preencher,
  folhaNova,
  vitoria,
  recorde,
};
