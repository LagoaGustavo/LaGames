/**
 * Sons do Papelito (docs/jogos/papelito-design.md, seções 4, 5.1, 5.2 e 7).
 *
 * Todos originais, sintetizados na hora com Web Audio: 0 KB de download, funcionam offline.
 *
 * - UM único AudioContext, criado só no primeiro toque (destravarSom), nunca ao carregar o
 *   módulo: os navegadores só liberam som depois de um gesto real do usuário. Se ele fechar
 *   ou emperrar (iPhone depois de uma ligação), um toque seguinte o troca por outro.
 * - Suspenso quando o app sai da tela; retomado ao voltar (ou no próximo toque).
 * - Cadeia: vozes → mestre (GainNode) → compressor → alto-falante. O compressor deixa tudo
 *   alto sem distorcer, mesmo quando vários sons se somam.
 * - Alto-falante de celular corta abaixo de ~250 Hz: a energia fica entre 0,5 e 4 kHz e todo
 *   som "grave" leva harmônicos médios (saturação, ondas ricas, oitavas).
 * - Som é enfeite: nenhuma função daqui lança erro para o jogo.
 */

/* ------------------------------------------------------------------ Tipos públicos */

export type NomeDoSom =
  | 'papel' // desdobrar/dobrar papel (ruído curto e seco)
  | 'plop' // papelito caindo no pote
  | 'toc' // tampa do pote fechando
  | 'assinatura' // assinatura sonora do time (opcoes.time 0..3)
  | 'contagem' // bipe do 3-2-1 (opcoes.tom: 0, 2, 4)
  | 'ja' // o "Já!" depois do 3-2-1
  | 'acerto' // 3 notas subindo, brilhante; opcoes.tom = semitons acima (sequência)
  | 'selo' // camada extra quando aparece "3 seguidas!"
  | 'pular' // glissando descendo, curto, grave, sem soar como erro
  | 'voltar' // glissando subindo, curto ("rebobinar")
  | 'sting' // aviso de 2 toques
  | 'tique' // clique seco agudo; opcoes.tom em semitons
  | 'coracao' // "tum-tum" com harmônicos médios
  | 'buzina' // tempo esgotado: áspera, percussiva, ~0,8 s
  | 'ultimo' // "Último papelito!": sinal curto ascendente
  | 'esvaziou' // fanfarra curta (~1,5 s)
  | 'virou' // assinatura ascendente própria
  | 'roleta' // tique da roleta passando por uma fatia
  | 'roletaFim' // a roleta parou (estouro)
  | 'rufar' // rufar de tambor (~1,8 s)
  | 'vitoria' // explosão + fanfarra de vitória (~2,2 s)
  | 'alarme'; // "É a sua vez!" (vários celulares): campainha insistente (~1,3 s)

export interface PreferenciasDeSom {
  ligado: boolean;
  tique: boolean;
  noSilencioso: boolean;
}

/* ------------------------------------------------------------------ Constantes */

/** Volume do mestre, antes do compressor. */
const VOLUME_MESTRE = 0.9;
/** Piso das rampas exponenciais (elas não aceitam chegar a 0). */
const SILENCIO = 0.0001;
/** Folga entre "agora" e o início de um som tocado na hora (s). */
const FOLGA_S = 0.01;
/**
 * Logo depois de um destravar, o contexto ainda não está rodando (o resume() é assíncrono).
 * Um som pedido nessa janela espera o áudio ligar, e só toca se a espera não passar disto (ms):
 * som muito atrasado confunde mais do que som nenhum.
 */
const ESPERA_DO_DESTRAVAR_MS = 500;
/**
 * Contexto ainda parado tanto tempo depois de um resume() pedido num gesto está emperrado
 * (o iPhone, depois de uma ligação, às vezes fica em "interrupted" para sempre): o próximo
 * toque troca por um contexto novo (ms).
 */
const EMPERRADO_DEPOIS_DE_MS = 2000;
/** Falhas seguidas ao criar o contexto antes de desistir (o jogo segue mudo). */
const MAXIMO_DE_FALHAS_AO_CRIAR = 3;

/* Cronômetro: acorda a cada 25 ms e agenda no relógio do áudio o que cai nos próximos 120 ms. */
const ACORDAR_A_CADA_MS = 25;
const ANTECEDENCIA_MS = 120;
/** Um som que perdeu a hora por mais que isso (thread ocupada) é descartado: tique atrasado confunde. */
const ATRASO_TOLERADO_MS = 120;
/** A buzina toca mesmo atrasada: a tela de TEMPO! também atrasou. */
const ATRASO_TOLERADO_BUZINA_MS = 1500;
/** Se os relógios (áudio x página) se afastarem mais que isso (contexto pausou), refaz a âncora. */
const DERIVA_MAXIMA_S = 0.04;
/** Maior latência de saída compensada (fones Bluetooth chegam a ~0,2 s). */
const LATENCIA_MAXIMA_S = 0.3;

/* ------------------------------------------------------------------ Estado do módulo */

interface Motor {
  ac: AudioContext;
  mestre: GainNode;
  /** Ruído branco gerado uma vez e reaproveitado por todos os sons de ruído. */
  ruido: AudioBuffer;
  /** Curva de saturação suave (tanh): dá à buzina harmônicos ásperos sem estourar. */
  curva: Float32Array<ArrayBuffer>;
}

/** Um resume() pedido num gesto e ainda não atendido. */
interface Retomada {
  ac: AudioContext;
  /** Resolve quando o contexto volta a rodar. */
  promessa: Promise<void>;
  /** Primeiro pedido sem resposta: diz se o contexto emperrou. */
  desde: number;
  /** Pedido mais recente: os sons tocados logo depois dele esperam o áudio ligar. */
  ultimo: number;
}

let motor: Motor | null = null;
/** Criações do contexto que falharam em seguida (sem Web Audio: já começa no máximo). */
let falhasAoCriar = 0;
let retomada: Retomada | null = null;
let preferencias: PreferenciasDeSom = { ligado: true, tique: true, noSilencioso: true };
let vibracaoLigada = true;

/* ------------------------------------------------------------------ API: som */

/** Cria o contexto de áudio (se ainda não existe) e o destrava. Chamar DENTRO de um click/pointerup do usuário. Idempotente e barato. */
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
    // "suspended" (nunca tocou, ou o app saiu da tela) ou "interrupted" (iPhone: ligação, Siri,
    // alarme). O resume() tem de sair daqui, de dentro do gesto.
    const agora = performance.now();
    cutucar(ac);
    const promessa = Promise.resolve(ac.resume());
    promessa.catch(() => undefined);
    retomada = { ac, promessa, desde: retomada?.ac === ac ? retomada.desde : agora, ultimo: agora };
  } catch {
    /* som é enfeite: o jogo segue mudo e o próximo toque tenta de novo */
  }
}

/**
 * Ao sair do jogo: fecha o áudio, para de ouvir a visibilidade e devolve a sessão de áudio
 * do iPhone ao normal (a música de outro app volta a tocar). O próximo destravarSom recria tudo.
 */
export function desligarSom(): void {
  document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  descartarMotor();
  const sessao = (navigator as Navigator & { audioSession?: SessaoDeAudio }).audioSession;
  try {
    if (sessao && sessao.type !== 'auto') sessao.type = 'auto';
  } catch {
    /* navegador recusou: segue */
  }
}

/** Aplica preferências (som ligado, tique do cronômetro, tocar no iPhone em modo silencioso via navigator.audioSession.type='playback' quando existir). */
export function definirPreferenciasDeSom(p: PreferenciasDeSom): void {
  preferencias = { ligado: p.ligado, tique: p.tique, noSilencioso: p.noSilencioso };
  aplicarSessaoDeAudio();
  if (!motor) return;
  try {
    const ganho = motor.mestre.gain;
    const agora = motor.ac.currentTime;
    ganho.cancelScheduledValues(agora);
    ganho.setValueAtTime(ganho.value, agora);
    ganho.setTargetAtTime(preferencias.ligado ? VOLUME_MESTRE : 0, agora, 0.015);
  } catch {
    /* sem efeito: na próxima chamada tenta de novo */
  }
}

/** Toca um som agora (no-op silencioso se o som estiver desligado ou o contexto ainda não existir/estiver travado). */
export function tocar(nome: NomeDoSom, opcoes?: { tom?: number; time?: number }): void {
  const m = motor;
  const voz = VOZES[nome];
  if (!m || !voz || !preferencias.ligado) return;
  const o: OpcoesDeSom = { tom: opcoes?.tom, time: opcoes?.time };
  if (m.ac.state === 'running') {
    tocarJa(m, voz, o);
    return;
  }
  // Logo depois de um destravar o áudio ainda está ligando: o som espera por ele, mas pouco.
  // Se o resume() falhar ou demorar, o som perde a vez (nada de rajada atrasada depois).
  const r = retomada;
  const pedidoEm = performance.now();
  if (!r || r.ac !== m.ac || pedidoEm - r.ultimo > ESPERA_DO_DESTRAVAR_MS) return;
  r.promessa.then(
    () => {
      const aTempo = performance.now() - pedidoEm <= ESPERA_DO_DESTRAVAR_MS;
      if (aTempo && motor === m && preferencias.ligado && m.ac.state === 'running') tocarJa(m, voz, o);
    },
    () => undefined,
  );
}

function tocarJa(m: Motor, voz: Voz, o: OpcoesDeSom): void {
  try {
    voz(mesaDe(m), m.ac.currentTime + FOLGA_S, o);
  } catch {
    /* som é enfeite: nunca derruba o jogo */
  }
}

/**
 * Agenda no relógio do áudio os sons do cronômetro de um turno, a partir de agora:
 * - sting único quando restar min(20 s, total/3) — só se esse ponto for maior que 10 s;
 * - tique 1 por segundo nos últimos 10 s (se preferência tique ligada);
 * - nos últimos 5 s: tique 2 por segundo subindo 1 semitom por segundo + 'coracao' 1 por segundo;
 * - 'buzina' no zero.
 * restanteMs e totalMs em milissegundos. Devolve a função que CANCELA tudo o que foi agendado
 * (pausa, rodada acabou, saiu).
 *
 * Como funciona: os momentos são medidos pelo relógio da página (o mesmo do cronômetro na
 * tela) e convertidos para o relógio do áudio com uma âncora. Um laço acorda a cada 25 ms e
 * agenda só o que cai nos próximos 120 ms, então o som acompanha a tela mesmo se o áudio
 * pausar e voltar (a âncora é refeita). Cancelar para o laço e cala (stop + disconnect) tudo o
 * que já estava na fila e ainda não começou; o que já está soando (no máximo 0,8 s) termina
 * sozinho, como a buzina quando a tela troca logo depois do zero.
 */
export function agendarCronometro(restanteMs: number, totalMs: number): () => void {
  if (!Number.isFinite(restanteMs) || restanteMs <= 0) return () => undefined;

  const eventos = eventosDoCronometro(restanteMs, Number.isFinite(totalMs) ? totalMs : restanteMs);
  const ultimoEmMs = eventos[eventos.length - 1].emMs;
  const inicio = performance.now();
  const fontes: FonteAgendada[] = [];
  let proximo = 0;
  let ancora: Ancora | null = null;
  let cancelado = false;

  const acordar = (): void => {
    if (cancelado) return;
    const decorrido = performance.now() - inicio;
    if (proximo >= eventos.length || decorrido > ultimoEmMs + ATRASO_TOLERADO_BUZINA_MS) {
      clearInterval(relogio);
      return;
    }
    const m = motor;
    // Áudio travado: espera. O que passar da hora enquanto isso é descartado abaixo.
    if (!m || m.ac.state !== 'running') return;
    try {
      ancora = ajustarAncora(ancora, lerRelogio(m.ac));
      // Com a âncora da saída, o som é agendado antes do "agora" do áudio pela latência
      // (Bluetooth chega a 200 ms): a janela cresce o mesmo tanto para ele não chegar atrasado.
      const latenciaMs = limitar((m.ac.currentTime - paraAudio(ancora, performance.now())) * 1000, 0, LATENCIA_MAXIMA_S * 1000);
      const janela = decorrido + ANTECEDENCIA_MS + latenciaMs;
      while (proximo < eventos.length && eventos[proximo].emMs <= janela) {
        const ev = eventos[proximo++];
        const atraso = decorrido - ev.emMs;
        const tolerado = ev.nome === 'buzina' ? ATRASO_TOLERADO_BUZINA_MS : ATRASO_TOLERADO_MS;
        if (atraso > tolerado || !preferencias.ligado || (ev.tique && !preferencias.tique)) continue;
        const t = Math.max(paraAudio(ancora, inicio + ev.emMs), m.ac.currentTime + 0.005);
        VOZES[ev.nome](mesaDe(m, fontes), t, { tom: ev.tom });
      }
    } catch {
      /* som é enfeite */
    }
  };

  const relogio = setInterval(acordar, ACORDAR_A_CADA_MS);
  acordar();

  return () => {
    if (cancelado) return;
    cancelado = true;
    clearInterval(relogio);
    for (const f of fontes.splice(0)) calarSeNaoComecou(f);
  };
}

/* ------------------------------------------------------------------ API: vibração */

const PADROES_DE_VIBRACAO: Record<Parameters<typeof vibrar>[0], number | number[]> = {
  acerto: 20,
  pular: 10,
  critico: 30,
  tempo: [300, 100, 300, 100, 600],
  vitoria: [80, 60, 80, 60, 200],
  curta: 15,
  alarme: [250, 120, 250, 120, 250, 120, 500],
};

/** Vibração (só onde existir navigator.vibrate; no-op no iPhone). Padrões do design (seção 5.2). Respeita definirVibracao. */
export function vibrar(padrao: 'acerto' | 'pular' | 'critico' | 'tempo' | 'vitoria' | 'curta' | 'alarme'): void {
  if (!vibracaoLigada || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(PADROES_DE_VIBRACAO[padrao]);
  } catch {
    /* sem vibração */
  }
}

export function definirVibracao(ligada: boolean): void {
  const estava = vibracaoLigada;
  vibracaoLigada = ligada;
  // Só ao desligar (não ao carregar a preferência): o Chrome reclama de vibrate() antes do 1º toque.
  if (ligada || !estava || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(0); // para uma vibração longa em andamento
  } catch {
    /* sem vibração */
  }
}

/* ------------------------------------------------------------------ Contexto e cadeia */

/** Cria o contexto e a cadeia (só de dentro de destravarSom, isto é, de um gesto). */
function criarMotor(): Motor | null {
  const janela =
    typeof window === 'undefined'
      ? undefined
      : (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext });
  const Construtor = janela?.AudioContext ?? janela?.webkitAudioContext;
  if (!Construtor) {
    falhasAoCriar = MAXIMO_DE_FALHAS_AO_CRIAR; // navegador sem Web Audio: nem tenta de novo
    return null;
  }
  let ac: AudioContext;
  try {
    ac = new Construtor({ latencyHint: 'interactive' });
  } catch {
    try {
      ac = new Construtor(); // navegadores antigos não aceitam opções
    } catch {
      falhasAoCriar++;
      return null;
    }
  }

  try {
    // Compressor no fim da cadeia: segura os picos quando os sons se somam e, com o ganho de
    // compensação automático, deixa os sons baixos mais presentes numa sala barulhenta.
    const compressor = ac.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 10;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.2;

    const mestre = ac.createGain();
    mestre.gain.value = preferencias.ligado ? VOLUME_MESTRE : 0;
    mestre.connect(compressor);
    compressor.connect(ac.destination);

    // Voltou a rodar (resume atendido, fim de uma interrupção): esquece o pedido pendente.
    ac.addEventListener('statechange', () => {
      if (ac.state === 'running' && retomada?.ac === ac) retomada = null;
    });
    // Mesma função sempre: se o contexto for trocado, o ouvinte não se repete.
    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    const novo: Motor = { ac, mestre, ruido: criarRuido(ac), curva: criarCurva() };
    falhasAoCriar = 0;
    return novo;
  } catch {
    falhasAoCriar++;
    fechar(ac);
    return null;
  }
}

/** O contexto não tem mais volta: fechado, ou parado há tempo demais apesar dos resume() feitos em gestos. */
function semVolta(ac: AudioContext): boolean {
  if (ac.state === 'closed') return true;
  if (ac.state === 'running' || !retomada || retomada.ac !== ac) return false;
  return performance.now() - retomada.desde > EMPERRADO_DEPOIS_DE_MS;
}

/** Larga o contexto atual (fecha e solta a cadeia); quem chamou cria outro, ainda dentro do gesto. */
function descartarMotor(): void {
  const velho = motor;
  motor = null;
  retomada = null;
  if (!velho) return;
  try {
    velho.mestre.disconnect();
  } catch {
    /* já estava solto */
  }
  fechar(velho.ac);
}

function fechar(ac: AudioContext): void {
  try {
    if (ac.state !== 'closed') ac.close().catch(() => undefined);
  } catch {
    /* já estava fechado */
  }
}

/**
 * Saiu da tela: suspende o áudio (nada do Papelito toca escondido, o turno pausa sozinho),
 * o que poupa bateria e devolve o áudio do aparelho aos outros apps. Voltou: tenta retomar.
 * Sem gesto pode ser recusado; aí o próximo toque (destravarSom) retoma.
 */
function aoMudarVisibilidade(): void {
  const m = motor;
  if (!m) return;
  try {
    if (document.visibilityState === 'hidden') {
      if (m.ac.state !== 'running') return;
      // Se voltou antes de a suspensão terminar, retoma logo depois dela.
      m.ac.suspend().then(aoMudarVisibilidade, () => undefined);
    } else if (m.ac.state !== 'running' && m.ac.state !== 'closed') {
      m.ac.resume().catch(() => undefined);
    }
  } catch {
    /* fica para o próximo toque */
  }
}

/** Toca um buffer mudo de 1 amostra: em iPhones mais antigos é isso que destrava o áudio. */
function cutucar(ac: AudioContext): void {
  const fonte = ac.createBufferSource();
  fonte.buffer = ac.createBuffer(1, 1, ac.sampleRate);
  fonte.connect(ac.destination);
  fonte.onended = () => fonte.disconnect();
  fonte.start(0);
}

/** Audio Session API (Safari 16.4+), que ainda não está no lib.dom do TypeScript. */
type TipoDeSessaoDeAudio = 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';

interface SessaoDeAudio {
  type: TipoDeSessaoDeAudio;
}

/**
 * iPhone no modo silencioso: com a sessão em 'playback' o som toca mesmo assim (e pausa a
 * música de outro app). Com o som desligado ou a opção desligada, volta ao comportamento normal.
 */
function aplicarSessaoDeAudio(): void {
  if (typeof navigator === 'undefined') return;
  const sessao = (navigator as Navigator & { audioSession?: SessaoDeAudio }).audioSession;
  if (!sessao) return;
  const tipo: TipoDeSessaoDeAudio = preferencias.ligado && preferencias.noSilencioso ? 'playback' : 'auto';
  try {
    if (sessao.type !== tipo) sessao.type = tipo;
  } catch {
    /* navegador recusou: segue com o padrão */
  }
}

function criarRuido(ac: BaseAudioContext): AudioBuffer {
  const amostras = Math.floor(ac.sampleRate * 1.5);
  const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < amostras; i++) dados[i] = Math.random() * 2 - 1;
  return buffer;
}

function criarCurva(): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curva = new Float32Array(n);
  const k = 3;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curva[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return curva;
}

/* ------------------------------------------------------------------ Relógio do cronômetro */

interface EventoDoCronometro {
  /** Quando tocar, em ms depois do agendamento. */
  emMs: number;
  nome: NomeDoSom;
  tom?: number;
  /** É um tique: obedece à preferência "Tique do cronômetro". */
  tique?: boolean;
}

/** Lista, em ordem, os sons do resto do turno (o que já passou fica de fora). */
function eventosDoCronometro(restanteMs: number, totalMs: number): EventoDoCronometro[] {
  const eventos: EventoDoCronometro[] = [];
  const quandoFaltar = (faltandoMs: number, ev: Omit<EventoDoCronometro, 'emMs'>): void => {
    if (faltandoMs <= restanteMs) eventos.push({ ...ev, emMs: restanteMs - faltandoMs });
  };

  // Aviso: no menor entre 20 s e 1/3 do turno (30 s: não há; 45 s: 15 s; 60 s: 20 s).
  const aviso = Math.min(20_000, totalMs / 3);
  if (aviso > 10_000) quandoFaltar(aviso, { nome: 'sting' });

  // Alerta: tique seco 1 vez por segundo de 10 a 6.
  for (let s = 10; s >= 6; s--) quandoFaltar(s * 1000, { nome: 'tique', tom: 0, tique: true });

  // Crítico: 2 tiques por segundo, meio tom acima a cada segundo, e o coração.
  for (let s = 5; s >= 1; s--) {
    const degrau = 6 - s; // faltando 5 s: +1 … faltando 1 s: +5
    quandoFaltar(s * 1000, { nome: 'coracao' });
    quandoFaltar(s * 1000, { nome: 'tique', tom: degrau, tique: true });
    quandoFaltar(s * 1000 - 500, { nome: 'tique', tom: degrau, tique: true });
  }

  quandoFaltar(0, { nome: 'buzina' });
  return eventos.sort((a, b) => a.emMs - b.emMs);
}

/** Correspondência entre um instante do relógio do áudio e um da página (performance.now). */
interface Ancora {
  /** Contexto dono do relógio de áudio (se o contexto for trocado, a âncora não vale mais). */
  ac: BaseAudioContext;
  audio: number;
  parede: number;
  /** Veio do getOutputTimestamp (já desconta a latência de saída) e não do currentTime. */
  saida: boolean;
}

/**
 * Lê os dois relógios juntos. getOutputTimestamp diz o que está saindo no alto-falante agora,
 * então já desconta a latência de saída; se ele não existe ou não parece confiável, usa
 * currentTime.
 */
function lerRelogio(ac: AudioContext): Ancora {
  const parede = performance.now();
  try {
    const ts = ac.getOutputTimestamp?.();
    const audio = ts?.contextTime;
    const pagina = ts?.performanceTime;
    if (
      audio !== undefined &&
      pagina !== undefined &&
      audio > 0 &&
      pagina > 0 &&
      Math.abs(pagina - parede) < 250 &&
      audio <= ac.currentTime + 0.001 &&
      audio > ac.currentTime - 0.5
    ) {
      return { ac, audio, parede: pagina, saida: true };
    }
  } catch {
    /* usa o currentTime */
  }
  return { ac, audio: ac.currentTime, parede, saida: false };
}

/**
 * Mantém a âncora enquanto os relógios andam juntos e a refaz quando o áudio pausou ou o
 * contexto mudou. As duas fontes de leitura diferem entre si pela latência de saída: uma
 * leitura de fonte diferente só troca a âncora se for a melhor (a da saída) ou se a diferença
 * passar do que a latência explica. Assim um getOutputTimestamp instável não faz os tiques
 * oscilarem para a frente e para trás.
 */
function ajustarAncora(ancora: Ancora | null, agora: Ancora): Ancora {
  if (!ancora || ancora.ac !== agora.ac) return agora;
  const deriva = Math.abs(agora.audio - paraAudio(ancora, agora.parede));
  if (agora.saida === ancora.saida) return deriva > DERIVA_MAXIMA_S ? agora : ancora;
  return agora.saida || deriva > LATENCIA_MAXIMA_S + DERIVA_MAXIMA_S ? agora : ancora;
}

function paraAudio(ancora: Ancora, parede: number): number {
  return ancora.audio + (parede - ancora.parede) / 1000;
}

/* ------------------------------------------------------------------ Blocos de montagem */

interface FonteAgendada {
  no: AudioScheduledSourceNode;
  /** Início no relógio do áudio. */
  inicio: number;
  /** Nós que só existem para esta fonte (desligados junto com ela). */
  nos: AudioNode[];
}

/** Onde um som é montado. */
interface Mesa {
  ac: BaseAudioContext;
  saida: AudioNode;
  ruido: AudioBuffer;
  curva: Float32Array<ArrayBuffer>;
  /** Quando existe, guarda cada fonte criada (o cronômetro precisa poder cancelá-las). */
  fontes?: FonteAgendada[];
}

interface OpcoesDeSom {
  tom?: number;
  time?: number;
}

type Voz = (mesa: Mesa, t: number, opcoes: OpcoesDeSom) => void;

function mesaDe(m: Motor, fontes?: FonteAgendada[]): Mesa {
  return { ac: m.ac, saida: m.mestre, ruido: m.ruido, curva: m.curva, fontes };
}

/**
 * Agenda o fim de uma fonte já iniciada e a registra; ao terminar, desmonta seus nós (nada
 * fica pendurado no grafo) e sai da lista do cronômetro.
 */
function registrar(mesa: Mesa, fonte: AudioScheduledSourceNode, inicio: number, fim: number, nos: AudioNode[]): void {
  fonte.stop(fim);
  const agendada: FonteAgendada = { no: fonte, inicio, nos };
  const lista = mesa.fontes;
  lista?.push(agendada);
  fonte.onended = () => {
    desmontar(agendada);
    const i = lista ? lista.indexOf(agendada) : -1;
    if (lista && i >= 0) lista.splice(i, 1);
  };
}

function desmontar(f: FonteAgendada): void {
  for (const no of [f.no, ...f.nos]) {
    try {
      no.disconnect();
    } catch {
      /* já estava solto */
    }
  }
}

/**
 * Cancelamento do cronômetro: uma fonte que ainda não começou é parada (stop antes do início
 * = nunca toca) e desmontada na hora. A que já está soando termina sozinha.
 */
function calarSeNaoComecou(f: FonteAgendada): void {
  try {
    if (f.inicio <= f.no.context.currentTime) return;
    f.no.stop();
  } catch {
    /* contexto fechado ou stop repetido (navegadores antigos): desmontar já basta */
  }
  desmontar(f);
}

/**
 * Envelope de volume: sobe em `ataque`, segura `sustentar` e cai exponencialmente até `fim`.
 * Devolve o instante em que o som de fato termina.
 */
function envelope(p: AudioParam, t: number, pico: number, ataque: number, sustentar: number, fim: number): number {
  const topo = t + Math.max(ataque, 0.0005);
  const queda = topo + Math.max(sustentar, 0);
  const final = Math.max(fim, queda + 0.005);
  const nivel = Math.max(pico, SILENCIO);
  p.setValueAtTime(SILENCIO, t);
  p.linearRampToValueAtTime(nivel, topo);
  if (sustentar > 0) p.setValueAtTime(nivel, queda);
  p.exponentialRampToValueAtTime(SILENCIO, final);
  return final;
}

interface Filtro {
  tipo: BiquadFilterType;
  freq: number;
  /** Varre o corte até este valor ao longo do som. */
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
  /** Início no relógio do áudio. */
  t: number;
  /** Duração até o silêncio (s). */
  dur: number;
  freq: number;
  forma?: OscillatorType;
  /** Volume de pico. */
  vol?: number;
  ataque?: number;
  sustentar?: number;
  /** Glissando exponencial até esta frequência... */
  freqFim?: number;
  /** ...em tantos segundos (padrão: a duração toda). */
  glide?: number;
  filtro?: Filtro;
  vibrato?: { hz: number; cents: number; atraso?: number };
}

/** Um oscilador com envelope (e, se pedido, glissando, filtro e vibrato). */
function tom(mesa: Mesa, o: Tom): void {
  const { ac } = mesa;
  const osc = ac.createOscillator();
  osc.type = o.forma ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, o.t);
  if (o.freqFim !== undefined) osc.frequency.exponentialRampToValueAtTime(o.freqFim, o.t + (o.glide ?? o.dur));

  const env = ac.createGain();
  const fim = envelope(env.gain, o.t, o.vol ?? 0.3, o.ataque ?? 0.004, o.sustentar ?? 0, o.t + o.dur);
  const nos: AudioNode[] = [env];
  if (o.filtro) {
    const f = filtro(ac, o.filtro, o.t, fim);
    osc.connect(f);
    f.connect(env);
    nos.push(f);
  } else {
    osc.connect(env);
  }
  env.connect(mesa.saida);

  osc.start(o.t);
  registrar(mesa, osc, o.t, fim + 0.02, nos);
  if (o.vibrato) vibrato(mesa, [osc], o.t, fim, o.vibrato.hz, o.vibrato.cents, o.vibrato.atraso ?? 0);
}

/** Vibrato (LFO no detune), opcionalmente entrando aos poucos depois de `atraso`. */
function vibrato(mesa: Mesa, alvos: OscillatorNode[], t: number, fim: number, hz: number, cents: number, atraso: number): void {
  const { ac } = mesa;
  const lfo = ac.createOscillator();
  lfo.frequency.value = hz;
  const profundidade = ac.createGain();
  profundidade.gain.setValueAtTime(atraso > 0 ? 0 : cents, t);
  if (atraso > 0) profundidade.gain.linearRampToValueAtTime(cents, t + atraso);
  lfo.connect(profundidade);
  for (const alvo of alvos) profundidade.connect(alvo.detune);
  lfo.start(t);
  registrar(mesa, lfo, t, fim + 0.02, [profundidade]);
}

interface Sopro {
  t: number;
  dur: number;
  vol?: number;
  ataque?: number;
  sustentar?: number;
  filtro: Filtro;
}

/** Ruído filtrado com envelope: papel, impactos, pratos, "whoosh". */
function sopro(mesa: Mesa, o: Sopro): void {
  const { ac } = mesa;
  const fonte = ac.createBufferSource();
  fonte.buffer = mesa.ruido;
  fonte.loop = true;
  const g = ac.createGain();
  const fim = envelope(g.gain, o.t, o.vol ?? 0.2, o.ataque ?? 0.002, o.sustentar ?? 0, o.t + o.dur);
  const f = filtro(ac, o.filtro, o.t, fim);
  fonte.connect(f);
  f.connect(g);
  g.connect(mesa.saida);
  // Começa num ponto sorteado do buffer: o mesmo ruído nunca soa igual duas vezes.
  fonte.start(o.t, Math.random() * (mesa.ruido.duration - 0.05));
  registrar(mesa, fonte, o.t, fim + 0.02, [f, g]);
}

/** Parciais de sino: [razão da frequência, amplitude, fração da duração]. */
const PARCIAIS_DO_SINO: readonly (readonly [number, number, number])[] = [
  [1, 1, 1],
  [2, 0.45, 0.6],
  [3, 0.2, 0.4],
  [4.2, 0.08, 0.25],
];

/** Sino brilhante: senoides em série com os agudos morrendo antes. */
function sino(mesa: Mesa, t: number, freq: number, vol: number, dur: number): void {
  for (const [razao, amplitude, fracao] of PARCIAIS_DO_SINO) {
    const f = freq * razao;
    if (f > 9000) continue;
    tom(mesa, { t, dur: Math.max(0.03, dur * fracao), freq: f, vol: vol * amplitude, ataque: 0.002 });
  }
}

/** Corda dedilhada: triângulo com uma oitava suave, ataque seco. */
function dedilhar(mesa: Mesa, t: number, freq: number, vol: number, dur: number): void {
  tom(mesa, { t, dur, freq, forma: 'triangle', vol, ataque: 0.002 });
  tom(mesa, { t, dur: dur * 0.6, freq: freq * 2, vol: vol * 0.3, ataque: 0.002 });
}

/**
 * Metal de fanfarra: duas dentes-de-serra levemente desafinadas num passa-baixas que abre no
 * ataque ("bláu"). `dobra`: entra tantos semitons abaixo e escorrega até a nota.
 */
function metal(
  mesa: Mesa,
  t: number,
  freq: number,
  dur: number,
  vol: number,
  o: { vibrato?: boolean; dobra?: number } = {},
): void {
  const { ac } = mesa;
  const fim = t + dur;
  const ataque = 0.018;
  const soltar = Math.min(0.15, dur * 0.45);
  const sustenta = Math.max(t + ataque + 0.001, fim - soltar);

  const corte = ac.createBiquadFilter();
  corte.type = 'lowpass';
  corte.Q.value = 1.5;
  corte.frequency.setValueAtTime(freq * 1.5, t);
  corte.frequency.exponentialRampToValueAtTime(Math.min(freq * 7, 6000), t + 0.03);
  corte.frequency.exponentialRampToValueAtTime(Math.min(freq * 4, 4500), t + 0.25);

  const g = ac.createGain();
  g.gain.setValueAtTime(SILENCIO, t);
  g.gain.linearRampToValueAtTime(vol, t + ataque);
  if (sustenta > t + ataque + 0.1) {
    g.gain.linearRampToValueAtTime(vol * 0.75, t + ataque + 0.1);
    g.gain.setValueAtTime(vol * 0.75, sustenta);
  } else {
    g.gain.setValueAtTime(vol, sustenta);
  }
  g.gain.exponentialRampToValueAtTime(SILENCIO, fim);
  corte.connect(g);
  g.connect(mesa.saida);

  const oscs = [-8, 8].map((desafino, i) => {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.detune.value = desafino;
    if (o.dobra) {
      osc.frequency.setValueAtTime(freq * 2 ** (o.dobra / 12), t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    } else {
      osc.frequency.setValueAtTime(freq, t);
    }
    const nivel = ac.createGain();
    nivel.gain.value = 0.5;
    osc.connect(nivel);
    nivel.connect(corte);
    osc.start(t);
    // Os nós compartilhados (filtro e volume) vão com a primeira fonte.
    registrar(mesa, osc, t, fim + 0.02, i === 0 ? [nivel, corte, g] : [nivel]);
    return osc;
  });
  if (o.vibrato) vibrato(mesa, oscs, t, fim, 5.5, 12, 0.3);
}

/**
 * Baque grave que aparece no celular. O alto-falante pequeno não toca o fundamental, então os
 * harmônicos do mesmo grave (dente-de-serra filtrada no meio) fazem o ouvido "completar" a
 * nota; o seno puro fica para fones e caixas boas.
 */
function baque(mesa: Mesa, t: number, vol: number, grave: number): void {
  const queda = { freq: grave, freqFim: grave * 0.65, glide: 0.1 };
  tom(mesa, { t, dur: 0.16, ...queda, vol: vol * 0.2, ataque: 0.003 });
  tom(mesa, {
    t,
    dur: 0.14,
    ...queda,
    forma: 'sawtooth',
    vol: vol * 1.2,
    ataque: 0.003,
    filtro: { tipo: 'bandpass', freq: 800, q: 1.2 },
  });
  sopro(mesa, { t, dur: 0.04, ataque: 0.001, vol: vol * 0.4, filtro: { tipo: 'bandpass', freq: 900 } });
}

/** Caixa (tambor): esteira de ruído + corpo curto. */
function caixa(mesa: Mesa, t: number, vol: number): void {
  sopro(mesa, { t, dur: 0.075, ataque: 0.001, vol, filtro: { tipo: 'bandpass', freq: 1900, q: 0.7 } });
  sopro(mesa, { t, dur: 0.04, ataque: 0.001, vol: vol * 0.5, filtro: { tipo: 'highpass', freq: 5000 } });
  tom(mesa, { t, dur: 0.045, freq: 400, freqFim: 300, forma: 'triangle', vol: vol * 0.6, ataque: 0.001 });
}

/** Estalinho (confete, estouro pequeno). */
function estalo(mesa: Mesa, t: number, vol: number): void {
  sopro(mesa, { t, dur: 0.05, ataque: 0.001, vol, filtro: { tipo: 'bandpass', freq: 2800, freqFim: 900 } });
  tom(mesa, { t, dur: 0.05, freq: 900, freqFim: 350, vol: vol * 0.6, ataque: 0.001 });
}

/** Frequência de uma nota, em semitons a partir do Lá 440 (3 = Dó5, 15 = Dó6). */
function nota(semitons: number): number {
  return 440 * 2 ** (semitons / 12);
}

/** Variação aleatória pequena (±fração) para sons repetidos não cansarem. */
function variar(valor: number, fracao: number): number {
  return valor * (1 + (Math.random() * 2 - 1) * fracao);
}

function limitar(valor: number, min: number, max: number): number {
  if (!Number.isFinite(valor)) return min;
  return Math.min(max, Math.max(min, valor));
}

function sorteio<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

/* ------------------------------------------------------------------ Os sons */

/** Papel desdobrando/dobrando: estalinhos secos de ruído agudo sobre um "fuu" curto. */
function papel(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.16, ataque: 0.03, vol: 0.15, filtro: { tipo: 'bandpass', freq: 1100, freqFim: 3200, q: 0.9 } });
  const estalos = 4 + Math.floor(Math.random() * 3);
  let instante = t;
  for (let i = 0; i < estalos; i++) {
    sopro(mesa, {
      t: instante,
      dur: 0.012 + Math.random() * 0.022,
      ataque: 0.001,
      vol: 0.28 + Math.random() * 0.3,
      filtro: { tipo: 'bandpass', freq: 1600 + Math.random() * 2200, q: 1.4 },
    });
    instante += 0.018 + Math.random() * 0.03;
  }
}

/** Papelito caindo no pote: "blup" que sobe rápido, com um toque de contato. */
function plop(mesa: Mesa, t: number): void {
  const k = variar(1, 0.04);
  tom(mesa, { t, dur: 0.12, freq: 520 * k, freqFim: 1250 * k, glide: 0.045, vol: 0.45, ataque: 0.003 });
  tom(mesa, { t, dur: 0.08, freq: 1040 * k, freqFim: 2500 * k, glide: 0.045, vol: 0.14, ataque: 0.003 });
  sopro(mesa, { t, dur: 0.018, ataque: 0.001, vol: 0.12, filtro: { tipo: 'bandpass', freq: 1600, q: 1.5 } });
}

/** Tampa do pote fechando: "toc" de cerâmica (parciais fora da série) e um "tic" ao assentar. */
function toc(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.03, ataque: 0.001, vol: 0.32, filtro: { tipo: 'bandpass', freq: 1300, q: 2 } });
  tom(mesa, { t, dur: 0.16, freq: 540, freqFim: 500, glide: 0.03, forma: 'triangle', vol: 0.42, ataque: 0.002 });
  tom(mesa, { t, dur: 0.09, freq: 1290, vol: 0.18, ataque: 0.002 });
  tom(mesa, { t, dur: 0.05, freq: 2230, vol: 0.08, ataque: 0.002 });
  const assenta = t + 0.085;
  sopro(mesa, { t: assenta, dur: 0.02, ataque: 0.001, vol: 0.14, filtro: { tipo: 'bandpass', freq: 1700, q: 2 } });
  tom(mesa, { t: assenta, dur: 0.08, freq: 590, forma: 'triangle', vol: 0.18, ataque: 0.002 });
  tom(mesa, { t: assenta, dur: 0.05, freq: 1410, vol: 0.08, ataque: 0.002 });
}

/** Motivo da assinatura: quinta abaixo → tônica → terça ("é a sua vez!"). */
const MOTIVO = [0, 5, 9] as const;
const RITMO_DO_MOTIVO = [0, 0.12, 0.24] as const;
const DURACAO_DO_MOTIVO = [0.16, 0.16, 0.5] as const;
/** Altura por time, na ordem das regras: ■ Sol4, ● Dó5, ▲ Ré5, ★ Fá5. */
const RAIZ_DO_TIME = [-2, 3, 5, 8] as const;

/**
 * Assinatura do time: o mesmo motivo de 3 notas, com timbre que lembra o símbolo.
 * ■ onda quadrada (firme) · ● seno redondo com vibrato · ▲ triângulo dedilhado (pontudo) ·
 * ★ sino com brilhos no fim.
 */
function assinatura(mesa: Mesa, t: number, o: OpcoesDeSom): void {
  const time = Math.round(limitar(o.time ?? 0, 0, 3));
  const raiz = RAIZ_DO_TIME[time];
  MOTIVO.forEach((intervalo, i) => {
    const f = nota(raiz + intervalo);
    const instante = t + RITMO_DO_MOTIVO[i];
    const dur = DURACAO_DO_MOTIVO[i];
    const ultima = i === MOTIVO.length - 1;
    switch (time) {
      case 0:
        tom(mesa, {
          t: instante,
          dur,
          freq: f,
          forma: 'square',
          vol: 0.16,
          ataque: 0.006,
          sustentar: ultima ? 0.12 : 0.04,
          filtro: { tipo: 'lowpass', freq: f * 6 },
        });
        break;
      case 1:
        tom(mesa, {
          t: instante,
          dur,
          freq: f,
          vol: 0.34,
          ataque: 0.018,
          sustentar: ultima ? 0.14 : 0.03,
          vibrato: ultima ? { hz: 6, cents: 14, atraso: 0.1 } : undefined,
        });
        tom(mesa, { t: instante, dur: dur * 0.8, freq: f * 2, vol: 0.12, ataque: 0.018 });
        break;
      case 2:
        dedilhar(mesa, instante, f, 0.38, dur);
        break;
      default:
        sino(mesa, instante, f, 0.3, dur * 1.2);
        if (ultima) {
          [17, 22, 26].forEach((acima, j) => sino(mesa, instante + 0.06 + j * 0.05, nota(raiz + acima), 0.06, 0.25));
        }
    }
  });
}

/** Bipe do 3-2-1 (Mi5 + degrau): curto, limpo, com uma oitava para atravessar a sala. */
function contagem(mesa: Mesa, t: number, o: OpcoesDeSom): void {
  const f = nota(7 + limitar(o.tom ?? 0, -12, 12));
  tom(mesa, { t, dur: 0.17, freq: f, forma: 'triangle', vol: 0.42, ataque: 0.004, sustentar: 0.07 });
  tom(mesa, { t, dur: 0.14, freq: f * 2, vol: 0.14, ataque: 0.004, sustentar: 0.05 });
  sopro(mesa, { t, dur: 0.015, ataque: 0.001, vol: 0.1, filtro: { tipo: 'highpass', freq: 3000 } });
}

/** "Já!": acorde de metal que entra escorregando de baixo, com brilho por cima. */
function ja(mesa: Mesa, t: number): void {
  for (const n of [14, 19, 23]) metal(mesa, t, nota(n), 0.42, 0.12, { dobra: -2 });
  tom(mesa, { t, dur: 0.3, freq: nota(14), forma: 'triangle', vol: 0.18, ataque: 0.004 });
  sino(mesa, t + 0.03, nota(31), 0.08, 0.4);
  sopro(mesa, { t, dur: 0.3, ataque: 0.004, vol: 0.1, filtro: { tipo: 'highpass', freq: 3500 } });
}

/** Acertou: "di-di-DING" (tônica, quinta, oitava), meio tom acima a cada acerto seguido. */
function acerto(mesa: Mesa, t: number, o: OpcoesDeSom): void {
  const base = 5 + limitar(o.tom ?? 0, 0, 12); // Ré5 + sequência
  const k = variar(1, 0.02);
  const volumes = [0.18, 0.2, 0.26];
  [0, 7, 12].forEach((intervalo, i) => {
    sino(mesa, t + i * 0.05, nota(base + intervalo) * k, volumes[i], i === 2 ? 0.32 : 0.12);
  });
  tom(mesa, { t: t + 0.1, dur: 0.14, freq: nota(base + 12) * k, forma: 'triangle', vol: 0.1, ataque: 0.002 });
}

/** Selo de sequência: cascata de brilhos subindo logo depois do "ding" (que toca junto). */
function selo(mesa: Mesa, t: number): void {
  const t0 = t + 0.12;
  [17, 19, 22, 24, 26, 29].forEach((n, i) => sino(mesa, t0 + i * 0.035, nota(n) * variar(1, 0.01), 0.1, 0.3));
  sopro(mesa, { t: t0, dur: 0.35, ataque: 0.2, vol: 0.07, filtro: { tipo: 'bandpass', freq: 2500, freqFim: 6000 } });
  tom(mesa, { t: t0 + 0.21, dur: 0.35, freq: nota(29), vol: 0.1, ataque: 0.01, vibrato: { hz: 7, cents: 25 } });
}

/** Pular: "fuum" descendo, macio. Estratégia, não erro: nada de dissonância. */
function pular(mesa: Mesa, t: number): void {
  const k = variar(1, 0.03);
  tom(mesa, { t, dur: 0.16, freq: 660 * k, freqFim: 280 * k, glide: 0.14, forma: 'triangle', vol: 0.38, ataque: 0.008 });
  tom(mesa, { t, dur: 0.12, freq: 1320 * k, freqFim: 560 * k, glide: 0.11, vol: 0.12, ataque: 0.008 });
  sopro(mesa, { t, dur: 0.17, ataque: 0.025, vol: 0.2, filtro: { tipo: 'bandpass', freq: 2600, freqFim: 650, q: 1.1 } });
}

/** Voltar: "rebobinar" (subida trêmula) e um clique de chegada. */
function voltar(mesa: Mesa, t: number): void {
  tom(mesa, {
    t,
    dur: 0.18,
    freq: 440,
    freqFim: 1320,
    glide: 0.15,
    forma: 'triangle',
    vol: 0.28,
    ataque: 0.01,
    vibrato: { hz: 26, cents: 70 },
  });
  sopro(mesa, { t, dur: 0.16, ataque: 0.02, vol: 0.12, filtro: { tipo: 'bandpass', freq: 700, freqFim: 3000, q: 1.2 } });
  tom(mesa, { t: t + 0.15, dur: 0.06, freq: 1480, vol: 0.12, ataque: 0.002 });
}

/** Aviso do cronômetro: "pa-PAM" de metal, quarta subindo, o segundo mais forte. */
function sting(mesa: Mesa, t: number): void {
  for (const n of [0, 7]) metal(mesa, t, nota(n), 0.12, 0.13);
  const segundo = t + 0.17;
  for (const n of [5, 12]) metal(mesa, segundo, nota(n), 0.26, 0.15);
  tom(mesa, { t: segundo, dur: 0.3, freq: nota(17), vol: 0.08, ataque: 0.004 });
}

/** Tique do cronômetro: clique seco e agudo; `tom` sobe em semitons. */
function tique(mesa: Mesa, t: number, o: OpcoesDeSom): void {
  const f = 1900 * 2 ** (limitar(o.tom ?? 0, -12, 12) / 12) * variar(1, 0.02);
  sopro(mesa, { t, dur: 0.012, ataque: 0.0005, vol: 0.5, filtro: { tipo: 'bandpass', freq: 3200, q: 0.8 } });
  tom(mesa, { t, dur: 0.04, freq: f, forma: 'triangle', vol: 0.4, ataque: 0.0005 });
}

/** Coração: "tum-tum", o segundo mais fraco. */
function coracao(mesa: Mesa, t: number): void {
  baque(mesa, t, 0.6, 140);
  baque(mesa, t + 0.16, 0.42, 120);
}

/** TEMPO!: buzina áspera e percussiva (~0,8 s), caindo um pouco no fim. */
function buzina(mesa: Mesa, t: number): void {
  const { ac } = mesa;
  const fim = t + 0.82;

  // impacto
  sopro(mesa, { t, dur: 0.09, ataque: 0.001, vol: 0.35, filtro: { tipo: 'bandpass', freq: 1500, q: 0.8 } });

  // corpo: duas dentes-de-serra quase em uníssono (o batimento dá o "rrr") e uma oitava
  // quadrada, saturadas; sem o sub (o celular não toca), com o meio realçado e um
  // passa-baixas que vai fechando
  const entrada = ac.createGain();
  entrada.gain.value = 0.9;
  const saturador = ac.createWaveShaper();
  saturador.curve = mesa.curva;
  saturador.oversample = '2x';
  const semSub = ac.createBiquadFilter();
  semSub.type = 'highpass';
  semSub.frequency.value = 320;
  semSub.Q.value = 0.7;
  const meio = ac.createBiquadFilter();
  meio.type = 'peaking';
  meio.frequency.value = 1500;
  meio.Q.value = 0.9;
  meio.gain.value = 7;
  const corte = ac.createBiquadFilter();
  corte.type = 'lowpass';
  corte.Q.value = 3;
  corte.frequency.setValueAtTime(4200, t);
  corte.frequency.exponentialRampToValueAtTime(1300, fim);
  const g = ac.createGain();
  g.gain.setValueAtTime(SILENCIO, t);
  g.gain.linearRampToValueAtTime(0.42, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.22, t + 0.3);
  g.gain.linearRampToValueAtTime(0.18, fim - 0.1);
  g.gain.exponentialRampToValueAtTime(SILENCIO, fim);
  entrada.connect(saturador);
  saturador.connect(semSub);
  semSub.connect(meio);
  meio.connect(corte);
  corte.connect(g);
  g.connect(mesa.saida);

  const vozes: [number, OscillatorType, number][] = [
    [247, 'sawtooth', 1],
    [262, 'sawtooth', 0.9],
    [497, 'square', 0.4],
  ];
  vozes.forEach(([freq, forma, nivel], i) => {
    const osc = ac.createOscillator();
    osc.type = forma;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.setValueAtTime(freq, fim - 0.35);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.93, fim);
    const ganho = ac.createGain();
    ganho.gain.value = nivel;
    osc.connect(ganho);
    ganho.connect(entrada);
    osc.start(t);
    registrar(mesa, osc, t, fim + 0.02, i === 0 ? [ganho, entrada, saturador, semSub, meio, corte, g] : [ganho]);
  });
}

/** "Último papelito!": dois pingos e um assobio que sobe. */
function ultimo(mesa: Mesa, t: number): void {
  for (const dt of [0, 0.08]) tom(mesa, { t: t + dt, dur: 0.06, freq: nota(17), forma: 'triangle', vol: 0.26, ataque: 0.002 });
  const assobio = t + 0.17;
  tom(mesa, {
    t: assobio,
    dur: 0.4,
    freq: nota(12),
    freqFim: nota(24),
    glide: 0.2,
    vol: 0.3,
    ataque: 0.02,
    sustentar: 0.12,
    vibrato: { hz: 8, cents: 30, atraso: 0.15 },
  });
  tom(mesa, {
    t: assobio,
    dur: 0.34,
    freq: nota(0),
    freqFim: nota(12),
    glide: 0.2,
    forma: 'triangle',
    vol: 0.1,
    ataque: 0.02,
    sustentar: 0.08,
  });
}

/** ESVAZIOU!: subida de três notas, golpe com prato e acorde de metal, brilhos caindo (~1,45 s). */
function esvaziou(mesa: Mesa, t: number): void {
  [5, 9, 12].forEach((n, i) => metal(mesa, t + i * 0.085, nota(n), 0.1, 0.13));
  const golpe = t + 0.27;
  baque(mesa, golpe, 0.45, 160);
  sopro(mesa, { t: golpe, dur: 1.2, ataque: 0.004, vol: 0.12, filtro: { tipo: 'highpass', freq: 3500 } });
  for (const n of [5, 9, 12, 17]) metal(mesa, golpe, nota(n), 1.15, 0.1, { vibrato: true });
  [29, 26, 24, 21, 19, 17].forEach((n, i) => sino(mesa, golpe + 0.1 + i * 0.07, nota(n), 0.07, 0.35));
}

/** VIROU!: "zuum" subindo, arpejo dedilhado e acorde que entra escorregando para cima. */
function virou(mesa: Mesa, t: number): void {
  sopro(mesa, { t, dur: 0.22, ataque: 0.17, vol: 0.12, filtro: { tipo: 'bandpass', freq: 700, freqFim: 4200, q: 1.3 } });
  [8, 12, 15, 20].forEach((n, i) => dedilhar(mesa, t + i * 0.045, nota(n), 0.2, 0.14));
  const acorde = t + 0.2;
  for (const n of [15, 20, 24]) metal(mesa, acorde, nota(n), 0.5, 0.1, { dobra: -1 });
  sino(mesa, acorde + 0.02, nota(32), 0.06, 0.5);
}

/** Roleta passando por uma fatia: "clac" curto de plástico, levemente diferente a cada vez. */
function roleta(mesa: Mesa, t: number): void {
  const k = variar(1, 0.03);
  sopro(mesa, { t, dur: 0.01, ataque: 0.0005, vol: 0.6, filtro: { tipo: 'bandpass', freq: 2600 * k, q: 3 } });
  tom(mesa, { t, dur: 0.04, freq: 1150 * k, forma: 'triangle', vol: 0.3, ataque: 0.0008 });
}

/** A roleta parou: estouro, chiado de confete e acorde dedilhado bem rápido. */
function roletaFim(mesa: Mesa, t: number): void {
  estalo(mesa, t, 0.45);
  baque(mesa, t, 0.35, 200);
  sopro(mesa, { t: t + 0.02, dur: 0.5, ataque: 0.01, vol: 0.09, filtro: { tipo: 'highpass', freq: 4000 } });
  [15, 19, 22, 27].forEach((n, i) => sino(mesa, t + 0.03 + i * 0.018, nota(n), 0.11, 0.6));
}

/** Rufar (~1,8 s): toques de caixa acelerando e crescendo sobre um chiado que sobe; termina seco. */
function rufar(mesa: Mesa, t: number): void {
  const dur = 1.8;
  sopro(mesa, { t, dur, ataque: dur - 0.05, vol: 0.12, filtro: { tipo: 'bandpass', freq: 2200, q: 0.6 } });
  let instante = t;
  let i = 0;
  while (instante < t + dur - 0.02) {
    const p = (instante - t) / dur;
    const acento = i % 2 === 0 ? 1 : 0.8;
    caixa(mesa, Math.max(t, instante + (Math.random() - 0.5) * 0.006), (0.1 + 0.32 * p * p) * acento * variar(1, 0.08));
    instante += 0.052 - 0.016 * p;
    i++;
  }
}

/** Vitória: explosão, fanfarra I–ii–V–I com o último acorde longo, brilhos e estalinhos (~2,2 s). */
function vitoria(mesa: Mesa, t: number): void {
  baque(mesa, t, 0.6, 170);
  sopro(mesa, { t, dur: 0.45, ataque: 0.003, vol: 0.4, filtro: { tipo: 'bandpass', freq: 2200, freqFim: 400, q: 0.7 } });
  sopro(mesa, { t, dur: 1.9, ataque: 0.004, vol: 0.13, filtro: { tipo: 'highpass', freq: 3500 } });

  const acordes: [inicio: number, dur: number, notas: number[]][] = [
    [0.02, 0.22, [-2, 3, 7, 10]],
    [0.3, 0.11, [0, 5, 8, 12]],
    [0.44, 0.11, [2, 5, 10, 14]],
    [0.6, 1.55, [3, 7, 10, 15, 19]],
  ];
  for (const [dt, dur, notas] of acordes) {
    for (const n of notas) metal(mesa, t + dt, nota(n), dur, 0.085, { vibrato: dur > 1 });
  }

  const brilhos = [15, 17, 19, 22, 24, 27, 29, 31];
  for (let i = 0; i < 10; i++) sino(mesa, t + 0.65 + i * 0.11 + Math.random() * 0.04, nota(sorteio(brilhos)), 0.06, 0.4);
  for (let i = 0; i < 4; i++) estalo(mesa, t + 0.7 + Math.random() * 0.9, 0.12 + Math.random() * 0.08);
}

/** "É a sua vez!": três rajadas de campainha (dois sinos alternando) e um "pa-PAM" no fim. */
function alarme(mesa: Mesa, t: number): void {
  for (let rajada = 0; rajada < 3; rajada++) {
    const t0 = t + rajada * 0.34;
    for (let k = 0; k < 4; k++) {
      const n = k % 2 === 0 ? 19 : 24;
      tom(mesa, { t: t0 + k * 0.06, dur: 0.07, freq: nota(n), forma: 'square', vol: 0.12, ataque: 0.002, filtro: { tipo: 'lowpass', freq: 4500 } });
      sino(mesa, t0 + k * 0.06, nota(n), 0.12, 0.1);
    }
  }
  sting(mesa, t + 1.05);
}

/** Todas as vozes, uma por nome (o Record garante que nenhum som ficou sem implementação). */
const VOZES: Record<NomeDoSom, Voz> = {
  papel,
  plop,
  toc,
  assinatura,
  contagem,
  ja,
  acerto,
  selo,
  pular,
  voltar,
  sting,
  tique,
  coracao,
  buzina,
  ultimo,
  esvaziou,
  virou,
  roleta,
  roletaFim,
  rufar,
  vitoria,
  alarme,
};
