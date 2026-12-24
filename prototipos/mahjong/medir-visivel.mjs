/** Quanto da face de uma peça LIVRE fica à vista (vizinha mais alta invade a borda): node medir-visivel.mjs */
import { livres, mulberry32 } from './base.mjs';
import { formacoes } from './formacoes.mjs';
import { encaixar } from './tela.mjs';
import { gerar, jogadores, jogar, restaEm } from './motor.mjs';
const s = mulberry32(8);
for (const f of formacoes) {
  const e = encaixar(f, { w: 304, h: 410 });
  let menorL = 1e9, menorA = 1e9, soma = 0, n = 0;
  for (let k = 0; k < 150; k++) {
    const t = gerar(f, 6, s), j = jogar(f, t.faces, jogadores.acaso, s);
    for (let m = 0; m < j.historia.length; m += 3) {
      const resta = restaEm(f, j.historia, m);
      for (const i of livres(f, resta)) {
        const c = e.caixas[i]; let dir = c.x + e.w, baixo = c.y + e.h;
        for (let v = 0; v < f.n; v++) if (resta[v] && f.pos[v].z > f.pos[i].z) {
          const d = e.caixas[v];
          const cruzaX = Math.min(c.x + e.w, d.x + e.w) - Math.max(c.x, d.x), cruzaY = Math.min(c.y + e.h, d.y + e.h) - Math.max(c.y, d.y);
          if (cruzaX <= 0 || cruzaY <= 0) continue;
          if (cruzaX < cruzaY) dir = Math.min(dir, d.x); else baixo = Math.min(baixo, d.y);
        }
        menorL = Math.min(menorL, dir - c.x); menorA = Math.min(menorA, baixo - c.y); soma += (dir - c.x) * (baixo - c.y) / (e.w * e.h); n++;
      }
    }
  }
  console.log(`${f.id.padEnd(13)} face ${e.w} x ${e.h}, degrau ${e.dx} x ${e.dy}: menor largura à vista ${menorL} px, menor altura ${menorA} px, em média ${(100 * soma / n).toFixed(0)}% da face`);
}
