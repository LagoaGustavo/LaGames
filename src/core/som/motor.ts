/**
 * O motor de som dos jogos (plano da Fase 5, decisão 15): o do Sudoku (src/games/sudoku/som.ts,
 * que veio do Papelito), tirado do jogo e com o que muda de um para outro como receita. Por ora só
 * o Truco usa; Papelito e Sudoku continuam com o deles e migram depois, em passo separado.
 *
 * - UM AudioContext por motor, criado no primeiro toque (`destravar`); se fechar ou emperrar
 *   (iPhone depois de uma ligação), um toque seguinte o troca por outro.
 * - Suspenso quando o app sai da tela; retomado ao voltar (ou no próximo toque).
 * - Sessão de áudio do iPhone pela receita: `ambient` (mistura com a música de outro app e obedece
 *   à chave de silêncio; o do Sudoku) ou `playback` (toca mesmo no silencioso: o jogo de mesa
 *   barulhento, o Truco, design 5.6). Com o som desligado, a sessão volta ao normal (`auto`).
 * - Cadeia: vozes → mestre (o volume da receita) → compressor suave → alto-falante.
 * - Rajada: o mesmo som pedido há menos de 60 ms toca a 60%. Teto: com muitas vozes soando, os
 *   sons frequentes novos são descartados (os outros nunca).
 * - Vibração (só onde existe `navigator.vibrate`): 60 ms entre duas, e só depois de um toque de
 *   verdade na página (sem ele o navegador recusa e reclama no console).
 * - Som é enfeite: nenhuma função daqui lança erro para o jogo.
 */

/** A sessão de áudio no iPhone (Audio Session API, Safari 16.4+). */
export type SessaoDoIPhone = 'ambient' | 'playback';

/** Para onde uma voz toca, com o ruído pronto e o ganho do pedido (rajada × volume). */
export interface Saida {
  ac: BaseAudioContext;
  saida: AudioNode;
  ruido: AudioBuffer;
  /** Multiplica o volume de tudo o que a voz toca. */
  ganho: number;
  /** Agenda o fim da fonte e desmonta os nós quando ela acabar (e conta a voz para o teto). */
  registrar(fonte: AudioScheduledSourceNode, fim: number, nos: readonly AudioNode[]): void;
}

/** Uma voz: toca no instante `t` do relógio do áudio. */
export type Voz = (saida: Saida, t: number) => void;

export interface ReceitaDoMotor<N extends string> {
  sessao: SessaoDoIPhone;
  /** O volume do mestre (0 a 1). */
  volume: number;
  /** Com mais fontes que isto soando, os `frequentes` novos não tocam. */
  tetoDeVozes: number;
  frequentes: ReadonlySet<N>;
  vozes: Readonly<Record<N, Voz>>;
  /** Sons que tocam no máximo uma vez a cada tanto (ms): o "tuc" de recusado. */
  espacados?: Readonly<Partial<Record<N, number>>>;
}

export interface PedidoDeSom {
  /** Tocar daqui a tanto (ms), no relógio do áudio. */
  emMs?: number;
  /** De 0 a 1 (a carta comum dos outros toca a 60%). */
  volume?: number;
}

export interface MotorDeSom<N extends string> {
  /** Cria o contexto (se ainda não existe) e o destrava. Chamar DENTRO de um toque. Idempotente. */
  destravar(): void;
  /** Ao sair do jogo: fecha o áudio e devolve a sessão do iPhone ao normal. */
  desligar(): void;
  /** A chave do som (a Config): desligado, o mestre vai a zero e a sessão volta ao normal. */
  ligar(ligado: boolean): void;
  /** Toca um som (nada se desligado, sem contexto, no teto ou espaçado demais). */
  tocar(nome: N, pedido?: PedidoDeSom): void;
  /** Vibra, se der e se a vibração estiver ligada. */
  vibrar(padrao: number | readonly number[]): void;
  ligarVibracao(ligada: boolean): void;
}

const FOLGA_S = 0.01;
const ESPERA_DO_DESTRAVAR_MS = 500;
const EMPERRADO_DEPOIS_DE_MS = 2000;
const MAXIMO_DE_FALHAS_AO_CRIAR = 3;
/** O mesmo som pedido antes disto toca mais baixo (ms). */
const RAJADA_MS = 60;
const VOLUME_NA_RAJADA = 0.6;
/** Entre duas vibrações (ms). */
const VIBRAR_A_CADA_MS = 60;

interface Contexto {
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

/** Audio Session API (Safari 16.4+), ainda fora do lib.dom. */
interface SessaoDeAudio {
  type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
}

function sessaoDeAudio(): SessaoDeAudio | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { audioSession?: SessaoDeAudio }).audioSession;
}

function fechar(ac: AudioContext): void {
  try {
    if (ac.state !== 'closed') ac.close().catch(() => undefined);
  } catch {
    /* já fechado */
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

/** Um segundo de ruído branco (as vozes tocam pedaços dele, filtrados). */
function criarRuido(ac: BaseAudioContext): AudioBuffer {
  const amostras = Math.floor(ac.sampleRate);
  const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < amostras; i++) dados[i] = Math.random() * 2 - 1;
  return buffer;
}

export function criarMotorDeSom<N extends string>(receita: ReceitaDoMotor<N>): MotorDeSom<N> {
  let contexto: Contexto | null = null;
  let falhasAoCriar = 0;
  let retomada: Retomada | null = null;
  let ligado = true;
  let vibracaoLigada = true;
  let ultimaVibracao = -Infinity;
  /** Fontes soando agora (para o teto). */
  let soando = 0;
  const ultimoPedido = new Map<N, number>();

  const registrar = (fonte: AudioScheduledSourceNode, fim: number, nos: readonly AudioNode[]) => {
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
  };

  /** Sem som, a sessão volta ao normal (a música de outro app segue sem o jogo). */
  const aplicarSessao = () => {
    const sessao = sessaoDeAudio();
    if (!sessao) return;
    const tipo = ligado ? receita.sessao : 'auto';
    try {
      if (sessao.type !== tipo) sessao.type = tipo;
    } catch {
      /* segue com o padrão */
    }
  };

  /** Saiu da tela: suspende (nada toca escondido). Voltou: tenta retomar (ou o próximo toque). */
  const aoMudarVisibilidade = () => {
    const c = contexto;
    if (!c) return;
    try {
      if (document.visibilityState === 'hidden') {
        if (c.ac.state !== 'running') return;
        c.ac.suspend().then(aoMudarVisibilidade, () => undefined);
      } else if (c.ac.state !== 'running' && c.ac.state !== 'closed') {
        c.ac.resume().catch(() => undefined);
      }
    } catch {
      /* fica para o próximo toque */
    }
  };

  const criar = (): Contexto | null => {
    const janela =
      typeof window === 'undefined' ? undefined : (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext });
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
      // Só segura os picos; não "levanta" os sons baixos.
      const compressor = ac.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 12;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;
      const mestre = ac.createGain();
      mestre.gain.value = ligado ? receita.volume : 0;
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
  };

  const semVolta = (ac: AudioContext): boolean => {
    if (ac.state === 'closed') return true;
    if (ac.state === 'running' || !retomada || retomada.ac !== ac) return false;
    return performance.now() - retomada.desde > EMPERRADO_DEPOIS_DE_MS;
  };

  const descartar = () => {
    const velho = contexto;
    contexto = null;
    retomada = null;
    soando = 0;
    if (!velho) return;
    try {
      velho.mestre.disconnect();
    } catch {
      /* já solto */
    }
    fechar(velho.ac);
  };

  const tocarJa = (c: Contexto, voz: Voz, ganho: number, atrasoMs: number) => {
    try {
      voz({ ac: c.ac, saida: c.mestre, ruido: c.ruido, ganho, registrar }, c.ac.currentTime + FOLGA_S + atrasoMs / 1000);
    } catch {
      /* som é enfeite */
    }
  };

  return {
    destravar() {
      if (falhasAoCriar >= MAXIMO_DE_FALHAS_AO_CRIAR) return;
      try {
        aplicarSessao();
        if (contexto && semVolta(contexto.ac)) descartar();
        if (!contexto) contexto = criar();
        if (!contexto) return;
        const { ac } = contexto;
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
    },

    desligar() {
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      descartar();
      ultimoPedido.clear();
      const sessao = sessaoDeAudio();
      try {
        if (sessao && sessao.type !== 'auto') sessao.type = 'auto';
      } catch {
        /* segue */
      }
    },

    ligar(ligar) {
      ligado = ligar;
      aplicarSessao();
      if (!contexto) return;
      try {
        const ganho = contexto.mestre.gain;
        const agora = contexto.ac.currentTime;
        ganho.cancelScheduledValues(agora);
        ganho.setValueAtTime(ganho.value, agora);
        ganho.setTargetAtTime(ligado ? receita.volume : 0, agora, 0.015);
      } catch {
        /* tenta de novo na próxima */
      }
    },

    tocar(nome, pedido = {}) {
      const c = contexto;
      if (!c || !ligado) return;
      const agora = performance.now();
      const anterior = ultimoPedido.get(nome) ?? -Infinity;
      const atraso = Math.max(0, pedido.emMs ?? 0);
      const espaco = receita.espacados?.[nome];
      if (espaco !== undefined && agora - anterior < espaco) return;
      if (receita.frequentes.has(nome) && soando > receita.tetoDeVozes) return;
      // Sons agendados não contam como rajada (a fila de estalos do dar, o arpejo).
      const rajada = atraso === 0 && agora - anterior < RAJADA_MS ? VOLUME_NA_RAJADA : 1;
      const ganho = rajada * Math.min(1, Math.max(0, pedido.volume ?? 1));
      if (atraso === 0 || espaco !== undefined) ultimoPedido.set(nome, agora);
      const voz = receita.vozes[nome];
      if (c.ac.state === 'running') return tocarJa(c, voz, ganho, atraso);
      const r = retomada;
      if (!r || r.ac !== c.ac || agora - r.ultimo > ESPERA_DO_DESTRAVAR_MS) return;
      r.promessa.then(
        () => {
          const passou = performance.now() - agora;
          if (passou <= ESPERA_DO_DESTRAVAR_MS && contexto === c && ligado && c.ac.state === 'running') tocarJa(c, voz, ganho, Math.max(0, atraso - passou));
        },
        () => undefined,
      );
    },

    vibrar(padrao) {
      if (!vibracaoLigada || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      const ativacao = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
      if (ativacao && !ativacao.hasBeenActive) return;
      const agora = performance.now();
      if (agora - ultimaVibracao < VIBRAR_A_CADA_MS) return;
      ultimaVibracao = agora;
      try {
        navigator.vibrate(typeof padrao === 'number' ? padrao : [...padrao]);
      } catch {
        /* sem vibração */
      }
    },

    ligarVibracao(ligada) {
      vibracaoLigada = ligada;
    },
  };
}

