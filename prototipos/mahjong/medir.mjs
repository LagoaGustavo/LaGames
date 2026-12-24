/** Medições de uma formação: node medir.mjs <id> [tabuleiros=200]. Tempo no PC, um processo por formação. */
import { mulberry32 } from './base.mjs';
import { porId } from './formacoes.mjs';
import { ateOndeDava, gerar, jogadores, jogar, rearranjar, resolver, restaEm } from './motor.mjs';

const f = porId(process.argv[2]), N = Number(process.argv[3] ?? 200);
const s = mulberry32(777);
const med = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
const max = (l) => l.reduce((a, b) => Math.max(a, b), 0);
const pct = (a, b) => `${((100 * a) / (b || 1)).toFixed(1)}%`;
const ms = (fn) => { const t = performance.now(); const r = fn(); return [r, performance.now() - t]; };
console.log(`\n== ${f.id}: ${f.n} peças, ${f.largura / 2} x ${f.altura / 2}, ${f.camadas} camadas, ${N} tabuleiros por linha`);
console.log('4x = quantos desenhos aparecem 4 vezes; "pares" = pares à vista por jogada, do jogador atento');
for (const parte of [0, 0.25, 0.5, 0.75, 1]) {
  const q = Math.round((parte * f.n) / 4);
  const tg = [], tent = [], vista = [], poucos = [], tv = [], tr = [], td = [], recuo = [], sobra = [];
  let desenhos = 0, tA = 0, tB = 0, mudou = 0, duv = 0, duvDica = 0, zero = 0;
  for (let k = 0; k < N; k++) {
    const [t, m] = ms(() => gerar(f, q, s));
    tg.push(m); tent.push(t.tentativas); desenhos = t.desenhos;
    const a = jogar(f, t.faces, jogadores.acaso, s), b = jogar(f, t.faces, jogadores.atento, s);
    if (!b.limpou) tB++;
    vista.push(med(b.opcoes)); poucos.push(b.opcoes.filter((v) => v <= 2).length / b.opcoes.length);
    // Dica: resolver no meio de uma partida ao acaso, num ponto que ainda pode ou não ter saída.
    if (k % 3 === 0) {
      const meio = restaEm(f, a.historia, Math.floor(a.historia.length * s() * 0.7));
      const [r, m2] = ms(() => resolver(f, t.faces, meio));
      td.push(m2); if (r.tem === null) duvDica++;
    }
    if (a.limpou) continue;
    tA++;
    sobra.push(a.resta.reduce((x, y) => x + y, 0));
    const [v, m3] = ms(() => rearranjar(f, t.faces, a.resta, s));
    tr.push(m3); if (v.mudouDeLugar) mudou++;
    if (tv.length < 150) {
      const [d, m4] = ms(() => ateOndeDava(f, t.faces, a.historia));
      tv.push(m4); recuo.push(a.historia.length - d.jogada); if (d.duvidas) duv++; if (d.jogada === 0) zero++;
    }
  }
  console.log([
    `4x=${q} (${desenhos} desenhos)`.padEnd(24),
    `trava: acaso ${pct(tA, N)} atento ${pct(tB, N)}`,
    `pares ${med(vista).toFixed(1)}, com 1 ou 2 só: ${pct(med(poucos), 1)}`,
    `gerar ${med(tg).toFixed(2)}/${max(tg).toFixed(1)} ms, até ${max(tent)} tentativas`,
    `dica ${med(td).toFixed(2)}/${max(td).toFixed(1)} ms (não sei ${duvDica}/${td.length})`,
    tA ? `ao travar: sobram ${med(sobra).toFixed(0)}; rearranjar ${med(tr).toFixed(2)}/${max(tr).toFixed(1)} ms, muda lugar ${pct(mudou, tA)}; voltar ${med(recuo).toFixed(1)} jogadas (máx ${max(recuo)}), ${med(tv).toFixed(1)}/${max(tv).toFixed(0)} ms, não sei ${duv}, voltou ao começo ${zero}, de ${tv.length}` : '',
  ].join(' | '));
}
