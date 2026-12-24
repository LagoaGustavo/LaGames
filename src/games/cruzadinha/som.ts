/**
 * Os sons e a vibração da Ciranda (design, seção 6), feitos na hora sobre o motor de src/core/som/:
 * uma marimba pequena, numa escala de 5 notas em que qualquer combinação soa bem. A melodia do fim é
 * nossa. Sessão `ambient` no iPhone: convive com a música da pessoa e obedece à chave de silêncio.
 */
import { tom } from '../../core/som/blocos';
import { criarMotorDeSom, type Saida, type Voz } from '../../core/som/motor';

const ESCALA = [0, 2, 4, 7, 9];
const SOL = 392;
const nota = (n: number) => SOL * 2 ** ((ESCALA[n % 5] + 12 * Math.floor(n / 5)) / 12);
/** O traço tem no máximo 7 letras, e as palavras também. */
const MAIOR = 7;

/** Uma batida: a tecla de madeira e o estalo curto dela. */
function bater(s: Saida, t: number, freq: number, vol: number, dur: number): void {
  tom(s, { t, dur, freq, vol });
  tom(s, { t, dur: dur * 0.3, freq: freq * 3.9, vol: vol * 0.22 });
}

const MELODIA = [[0, 0], [2, 0.18], [3, 0.36], [5, 0.54], [4, 0.81], [3, 0.99], [5, 1.17], [7, 1.44]] as const;

const VOZES: Record<string, Voz> = {
  extra(s, t) {
    bater(s, t, nota(5), 0.12, 0.3);
    bater(s, t + 0.09, nota(7), 0.12, 0.4);
  },
  nao: (s, t) => bater(s, t, 146, 0.12, 0.14),
  repetida: (s, t) => bater(s, t, nota(2), 0.1, 0.25),
  dica: (s, t) => bater(s, t, nota(6), 0.12, 0.45),
  mistura: (s, t) => [2, 0, 3, 1].forEach((n, i) => bater(s, t + i * 0.035, nota(n), 0.07, 0.12)),
  festa(s, t) {
    for (const [n, quando] of MELODIA) bater(s, t + quando, nota(n), 0.16, 0.5);
    for (const quando of [0, 0.36, 0.72, 1.08, 1.44]) bater(s, t + quando, 98, 0.2, 0.22);
    for (const n of [3, 5, 7]) bater(s, t + 1.44, nota(n), 0.1, 1.2);
  },
};
// Uma voz com nome próprio para cada nota: o motor abaixa o mesmo som repetido em 60 ms.
for (let n = 0; n < MAIOR; n++) {
  VOZES[`letra${n}`] = (s, t) => bater(s, t, nota(n), 0.13, 0.22);
  VOZES[`volta${n}`] = (s, t) => bater(s, t, nota(n) / 2, 0.08, 0.15);
}
for (let letras = 1; letras <= MAIOR; letras++) {
  VOZES[`acerto${letras}`] = (s, t) => {
    for (let i = 0; i < letras; i++) bater(s, t + 0.1 + i * 0.045, nota(i + 1), 0.11, 0.3);
    bater(s, t + 0.16 + letras * 0.045, nota(5), 0.15, 0.5);
    bater(s, t + 0.16 + letras * 0.045, nota(2), 0.1, 0.5);
  };
}

const motor = criarMotorDeSom<string>({
  sessao: 'ambient',
  volume: 0.9,
  tetoDeVozes: 48, // a festa sozinha usa 32 fontes, e a última palavra ainda está soando
  frequentes: new Set(Object.keys(VOZES).filter((v) => /^(letra|volta)/.test(v))),
  vozes: VOZES,
});

const passo = (n: number) => Math.min(MAIOR - 1, Math.max(0, n));

export const som = {
  /** Chamar dentro de um toque: o navegador só libera áudio num gesto. */
  destravar: (): void => motor.destravar(),
  desligar: (): void => motor.desligar(),
  ligar: (sim: boolean): void => motor.ligar(sim),
  ligarVibracao: (sim: boolean): void => motor.ligarVibracao(sim),
  /** Entrou a letra de número `n` do traço (a primeira é 0). */
  letra: (n: number): void => motor.tocar(`letra${passo(n)}`),
  volta: (n: number): void => motor.tocar(`volta${passo(n)}`),
  acerto(letras: number): void {
    motor.tocar(`acerto${Math.min(MAIOR, letras)}`);
    motor.vibrar(14);
  },
  extra(): void {
    motor.tocar('extra');
    motor.vibrar(8);
  },
  nao: (): void => motor.tocar('nao'),
  repetida: (): void => motor.tocar('repetida'),
  dica: (): void => motor.tocar('dica'),
  mistura: (): void => motor.tocar('mistura'),
  festa(): void {
    motor.tocar('festa');
    motor.vibrar([20, 60, 40]);
  },
  /** Para a pessoa ouvir ou sentir que ligou, na Config. */
  provar: (): void => motor.tocar('acerto4'),
  provarVibracao: (): void => motor.vibrar(30),
};
