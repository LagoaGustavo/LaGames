/** Tempo até achar um tabuleiro do nível: node medir-sorteio.mjs <formação> [n=120] */
import { mulberry32 } from './base.mjs';
import { porId } from './formacoes.mjs';
import { jogadores, jogar } from './motor.mjs';
import { niveis, sortear } from './niveis.mjs';
const f = porId(process.argv[2]), N = Number(process.argv[3] ?? 120), s = mulberry32(31337);
for (const nivel of Object.keys(niveis)) {
  let total = 0, pior = 0, mais = 0, fora = 0, acaso = 0, atento = 0, arm = 0;
  for (let k = 0; k < N; k++) {
    const t0 = performance.now(), t = sortear(f, nivel, s), d = performance.now() - t0;
    total += d; pior = Math.max(pior, d); mais = Math.max(mais, t.sorteios); if (!t.naFaixa) fora++; arm += t.armadilha / 24;
    for (let v = 0; v < 10; v++) { if (!jogar(f, t.faces, jogadores.acaso, s).limpou) acaso++; if (!jogar(f, t.faces, jogadores.atento, s).limpou) atento++; }
  }
  const p = (v, d) => `${((100 * v) / d).toFixed(0)}%`;
  console.log(`${f.id.padEnd(13)} ${nivel.padEnd(8)} média ${(total / N).toFixed(1)} ms, pior ${pior.toFixed(0)} ms, até ${mais} sorteios, fora da faixa ${fora}/${N} | trava: acaso ${p(acaso, N * 10)}, atento ${p(atento, N * 10)}`);
}
