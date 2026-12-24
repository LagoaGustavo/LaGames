/** Com o aviso na hora: node medir-aviso.mjs <formação> [n=150]. Joga ao acaso ou atento; se a jogada fecha a saída, desfaz e escolhe outra. */
import { mulberry32, pares } from './base.mjs';
import { porId } from './formacoes.mjs';
import { ateOndeDava, jogadores, jogar, resolver } from './motor.mjs';
import { niveis, sortear } from './niveis.mjs';
const f = porId(process.argv[2]), N = Number(process.argv[3] ?? 100), s = mulberry32(606);
for (const nivel of Object.keys(niveis)) for (const quem of ['acaso', 'atento']) {
  let avisos = 0, com = 0, pior = 0, total = 0, contas = 0, naoSei = 0, recuo = 0, jogadas = 0, travou = 0;
  for (let k = 0; k < N; k++) {
    const { faces } = sortear(f, nivel, s), resta = new Uint8Array(f.n).fill(1);
    const livreSemAviso = jogar(f, faces, jogadores[quem], s);
    if (!livreSemAviso.limpou) { travou++; const d = ateOndeDava(f, faces, livreSemAviso.historia); recuo += livreSemAviso.historia.length - d.jogada; jogadas += livreSemAviso.historia.length; }
    let meus = 0;
    while (resta.includes(1)) {
      let ps = pares(f, resta, faces);
      for (;;) {
        const p = jogadores[quem](f, resta, faces, ps, s);
        resta[p[0]] = resta[p[1]] = 0;
        const t0 = performance.now(), r = resolver(f, faces, resta), t = performance.now() - t0;
        total += t; contas++; pior = Math.max(pior, t); if (r.tem === null) naoSei++;
        if (r.tem !== false) break;
        meus++; resta[p[0]] = resta[p[1]] = 1; ps = ps.filter((x) => x !== p);
        if (!ps.length) throw new Error('sem par depois do aviso');
      }
    }
    avisos += meus; if (meus) com++;
  }
  console.log(`${f.id.padEnd(13)} ${nivel.padEnd(8)} ${quem.padEnd(7)} avisos por partida ${(avisos / N).toFixed(1)} (em ${((100 * com) / N).toFixed(0)}% das partidas) | conta por jogada ${(total / contas).toFixed(2)} ms, pior ${pior.toFixed(0)} ms, "não sei" ${naoSei} de ${contas} | sem aviso: trava ${((100 * travou) / N).toFixed(0)}%${travou ? `, na jogada ${(jogadas / travou).toFixed(0)}, e o erro foi ${(recuo / travou).toFixed(0)} jogadas antes` : ''}`);
}
