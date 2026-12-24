/** Dá para escolher tabuleiros por nível? node medir-niveis.mjs <formação> [n=250]
 *  Cada tabuleiro é jogado 24 vezes pelo jogador atento (os empates mudam); a parte que trava é a "armadilha" dele. */
import { livres, mulberry32 } from './base.mjs';
import { porId } from './formacoes.mjs';
import { gerar, jogadores, jogar, resolver, restaEm } from './motor.mjs';
const f = porId(process.argv[2]), N = Number(process.argv[3] ?? 250), s = mulberry32(4242);
const med = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
console.log(`\n== ${f.id}, ${f.n} peças, ${N} tabuleiros por linha`);
for (const parte of [0, 0.5, 1]) {
  const q = Math.floor((parte * f.n) / 4), faixas = { '0': 0, '1-20': 0, '21-45': 0, '46-75': 0, '76-100': 0 };
  const t0 = performance.now(), sol = [], ps = [], tardio = [];
  for (let k = 0; k < N; k++) {
    const t = gerar(f, q, s);
    let travou = 0;
    for (let v = 0; v < 24; v++) {
      const j = jogar(f, t.faces, jogadores.atento, s);
      if (!j.limpou) travou++;
      if (v === 0) j.historia.forEach((_, m) => { if (m % 4 === 0) { sol.push(livres(f, restaEm(f, j.historia, m)).length); ps.push(j.opcoes[m]); } });
    }
    const p = (100 * travou) / 24;
    faixas[p === 0 ? '0' : p <= 20 ? '1-20' : p <= 45 ? '21-45' : p <= 75 ? '46-75' : '76-100']++;
  }
  const cada = (performance.now() - t0) / N;
  console.log(`4x=${String(q).padStart(2)}: ${Object.entries(faixas).map(([k, v]) => `trava ${k}%: ${((100 * v) / N).toFixed(0)}% dos tabuleiros`).join(', ')} | medir um tabuleiro: ${cada.toFixed(1)} ms | peças livres à vista ${med(sol).toFixed(1)}, pares ${med(ps).toFixed(1)}`);
}
