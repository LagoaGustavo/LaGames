/** O sorteio por nível. "Armadilha" = em quantas de 24 partidas o jogador atento trava. */
import { gerar, jogadores, jogar } from './motor.mjs';
export const PARTIDAS = 24, LIMITE = 200;
export const niveis = {
  facil: { quartetos: () => 0, de: 0, ate: 0 },
  medio: { quartetos: (n) => Math.floor(n / 8), de: 1, ate: 10 },
  dificil: { quartetos: (n) => Math.floor(n / 4), de: 11, ate: 24 },
};
export function armadilha(f, faces, sorteio) {
  let t = 0;
  for (let v = 0; v < PARTIDAS; v++) if (!jogar(f, faces, jogadores.atento, sorteio).limpou) t++;
  return t;
}
/** Sorteia até cair na faixa. O limite é de tentativas, nunca de tempo: a mesma semente dá o mesmo tabuleiro. */
export function sortear(f, nivel, sorteio) {
  const { quartetos, de, ate } = niveis[nivel];
  let melhor = null;
  for (let t = 1; t <= LIMITE; t++) {
    const tab = gerar(f, quartetos(f.n), sorteio);
    if (nivel === 'facil') return { ...tab, armadilha: 0, sorteios: 1, naFaixa: true };
    const a = armadilha(f, tab.faces, sorteio), longe = Math.max(de - a, a - ate, 0);
    if (!melhor || longe < melhor.longe) melhor = { ...tab, armadilha: a, longe };
    if (!longe) return { ...melhor, sorteios: t, naFaixa: true };
  }
  return { ...melhor, sorteios: LIMITE, naFaixa: false };
}
