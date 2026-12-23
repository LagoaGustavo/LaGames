/**
 * Os sons e a vibração do Connect (design, seção 7), sintetizados na hora (0 KB, offline) sobre o
 * motor de src/core/som/.
 *
 * - Sessão `ambient` no iPhone: mistura com a música da pessoa e obedece à chave de silêncio.
 * - Tudo é a mesma cerâmica: um toque curto com parciais inarmônicas, numa escala de 5 notas em que
 *   qualquer combinação soa bem.
 * - Cada grau da escala é um som com nome próprio. O motor abaixa o MESMO som repetido em 60 ms; com
 *   um nome por grau, o arraste rápido sobe a escala sem abafar, e o teto de vozes segura o volume.
 */
import { sopro, tom, variar } from '../../core/som/blocos';
import { criarMotorDeSom, type Saida, type Voz } from '../../core/som/motor';
import { MAXIMO_DE_CORES } from './motor/geometria';

/* ------------------------------------------------------------------ A escala */

/** Dó, Ré, Mi, Sol, Lá: em semitons. */
const ESCALA = [0, 2, 4, 7, 9];
const DO_CENTRAL_AGUDO = 523.25;
/** Daqui para cima o toque fica estridente. */
const GRAU_MAXIMO = 11;

function frequencia(grau: number): number {
  const semitons = ESCALA[grau % ESCALA.length] + 12 * Math.floor(grau / ESCALA.length);
  return DO_CENTRAL_AGUDO * 2 ** (semitons / 12);
}

/** O passo do caminho vira grau. No alto, alterna as duas últimas notas em vez de bater na mesma. */
function grauDo(passo: number): number {
  const grau = Math.max(0, Math.round(passo) || 0);
  return grau <= GRAU_MAXIMO ? grau : GRAU_MAXIMO - ((grau - GRAU_MAXIMO) % 2);
}

/* ------------------------------------------------------------------ As vozes */

/** As parciais de um ladrilho batido: razão da frequência, força e quanto duram. */
const PARCIAIS = [
  [1, 1, 1],
  [2.76, 0.35, 0.6],
  [5.4, 0.12, 0.35],
] as const;

function ceramica(s: Saida, t: number, freq: number, vol: number, dur: number): void {
  const base = variar(freq, 0.006);
  for (const [razao, forca, quanto] of PARCIAIS) {
    tom(s, { t, dur: dur * quanto, freq: base * razao, vol: vol * forca, ataque: 0.001 });
  }
}

/** O estalinho seco do contato, que faz o toque soar como caco e não como sino. */
function contato(s: Saida, t: number, vol: number): void {
  sopro(s, { t, dur: 0.01, vol, ataque: 0.0005, filtro: { tipo: 'highpass', freq: 3000 } });
}

/** As notas altas parecem mais fortes ao ouvido: descem um pouco. */
const volumeNoGrau = (vol: number, grau: number) => vol * (1 - grau * 0.03);

const VOZES: Record<string, Voz> = {
  cortou(s, t) {
    ceramica(s, t, 196, 0.12, 0.09);
    contato(s, t, 0.03);
  },
  toque(s, t) {
    ceramica(s, t, frequencia(0), 0.08, 0.07);
  },
  // O acorde que assenta: Dó maior aberto, com o grave por baixo e as notas entrando uma a uma.
  acorde(s, t) {
    tom(s, { t, dur: 1.5, freq: frequencia(0) / 2, vol: 0.12, ataque: 0.012 });
    [0, 2, 3, 5].forEach((grau, k) => ceramica(s, t + 0.05 + k * 0.018, frequencia(grau), 0.09, 1.4));
  },
};

for (let grau = 0; grau <= GRAU_MAXIMO; grau++) {
  VOZES[`casa${grau}`] = (s, t) => {
    ceramica(s, t, frequencia(grau), volumeNoGrau(0.16, grau), 0.07);
    contato(s, t, 0.035);
  };
  VOZES[`recuo${grau}`] = (s, t) => ceramica(s, t, frequencia(grau) / 2, 0.07, 0.07);
  VOZES[`ligou${grau}`] = (s, t) => {
    ceramica(s, t, frequencia(grau), volumeNoGrau(0.16, grau), 0.12);
    contato(s, t, 0.035);
    ceramica(s, t + 0.08, frequencia(grau + 2), volumeNoGrau(0.16, grau + 2), 0.25);
  };
}
for (let par = 0; par < MAXIMO_DE_CORES; par++) {
  VOZES[`par${par}`] = (s, t) => ceramica(s, t, frequencia(par), volumeNoGrau(0.13, par), 0.35);
}

const FREQUENTES = new Set(Object.keys(VOZES).filter((nome) => /^(casa|recuo|cortou|toque)/.test(nome)));

/* ------------------------------------------------------------------ O motor do Connect */

const motor = criarMotorDeSom<string>({
  sessao: 'ambient',
  volume: 0.8,
  // Uns 6 toques soando juntos (4 fontes cada): é o que cabe num arraste rápido sem estourar.
  tetoDeVozes: 24,
  frequentes: FREQUENTES,
  vozes: VOZES,
});

const PRIMEIRA_NOTA_MS = 80;
const ENTRE_NOTAS_MS = 75;

let vibracaoDoPronto: ReturnType<typeof setTimeout> | undefined;

export const som = {
  /** Cria e destrava o áudio. Chamar dentro de um toque (o navegador só libera áudio num gesto). */
  destravar(): void {
    motor.destravar();
  },
  /** Ao sair do jogo: fecha o áudio e devolve a sessão do iPhone ao normal. */
  desligar(): void {
    clearTimeout(vibracaoDoPronto);
    motor.desligar();
  },
  ligar(sim: boolean): void {
    motor.ligar(sim);
  },
  ligarVibracao(sim: boolean): void {
    motor.ligarVibracao(sim);
  },
  /** O caminho entrou numa casa: `passo` é quantas já andou. */
  casa(passo: number): void {
    motor.tocar(`casa${grauDo(passo)}`);
  },
  recuar(passo: number): void {
    motor.tocar(`recuo${grauDo(passo)}`);
  },
  ligou(passo: number): void {
    motor.tocar(`ligou${grauDo(passo)}`);
    motor.vibrar(12);
  },
  cortou(): void {
    motor.tocar('cortou');
  },
  toque(): void {
    motor.tocar('toque');
  },
  /** O piso ficou pronto: uma nota por par e o acorde. */
  pronto(pares: number): void {
    const notas = Math.min(MAXIMO_DE_CORES, Math.max(0, pares));
    for (let par = 0; par < notas; par++) motor.tocar(`par${par}`, { emMs: PRIMEIRA_NOTA_MS + par * ENTRE_NOTAS_MS });
    motor.tocar('acorde', { emMs: PRIMEIRA_NOTA_MS + notas * ENTRE_NOTAS_MS });
    // Junto com a primeira nota: o último par acabou de vibrar, e o motor descarta a segunda em 60 ms.
    clearTimeout(vibracaoDoPronto);
    vibracaoDoPronto = setTimeout(() => motor.vibrar([20, 60, 40]), PRIMEIRA_NOTA_MS);
  },
};
