/** Peças que começam escondidas (menos de 25% da face à vista) e o que isso faz com o erro: node medir-escondidas.mjs [formação] */
import { mulberry32 } from './base.mjs';
import { formacoes } from './formacoes.mjs';
import { encaixar } from './tela.mjs';
import { ateOndeDava, jogadores, jogar, restaEm } from './motor.mjs';
import { sortear } from './niveis.mjs';
/** Parte da face de cada peça à vista, por amostra de pontos. */
export function vista(f, e, resta) {
  return f.pos.map((p, i) => {
    if (!resta[i]) return 0;
    const c = e.caixas[i], altas = f.pos.flatMap((q, j) => (resta[j] && q.z > p.z && Math.abs(q.x - p.x) < 4 && Math.abs(q.y - p.y) < 4 ? [e.caixas[j]] : []));
    let v = 0;
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
      const x = c.x + ((a + 0.5) * e.w) / 12, y = c.y + ((b + 0.5) * e.h) / 12;
      if (!altas.some((d) => x >= d.x && x < d.x + e.w && y >= d.y && y < d.y + e.h)) v++;
    }
    return v / 144;
  });
}
const s = mulberry32(77), so = process.argv[2];
for (const f of formacoes) {
  if (so && f.id !== so) continue;
  const e = encaixar(f, { w: 304, h: 410 }), v = vista(f, e, new Uint8Array(f.n).fill(1));
  let erros = 0, cegos = 0, ab = 0, soma = 0;
  for (let k = 0; k < 60; k++) {
    const t = sortear(f, 'dificil', s), j = jogar(f, t.faces, jogadores.acaso, s);
    if (j.limpou) continue;
    const d = ateOndeDava(f, t.faces, j.historia), resta = restaEm(f, j.historia, d.jogada), w = vista(f, e, resta), par = j.historia[d.jogada];
    erros++;
    if (t.faces.some((x, i) => x === t.faces[par[0]] && resta[i] && !par.includes(i) && w[i] < 0.25)) cegos++;
  }
  console.log(`${f.id.padEnd(13)} ${f.n} peças, ${f.largura / 2} colunas, face ${e.w} px: escondidas na abertura ${v.filter((x) => x < 0.25).length}, com metade ou mais à vista ${v.filter((x) => x >= 0.5).length} | Difícil: em ${cegos} de ${erros} erros, a outra peça igual estava escondida`);
}
