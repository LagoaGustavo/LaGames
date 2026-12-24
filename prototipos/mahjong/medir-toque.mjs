/** Tamanho da peça e acerto do toque: node medir-toque.mjs. O dedo é simulado (desvio normal em x e y). */
import { livres, mulberry32, pares } from './base.mjs';
import { formacoes, porId } from './formacoes.mjs';
import { encaixar, escolher, escolherPar } from './tela.mjs';
import { gerar, jogadores, jogar, restaEm } from './motor.mjs';

export const areas = { '320 x 568': { w: 304, h: 410 }, '360 x 640': { w: 344, h: 482 }, '360 x 780': { w: 344, h: 622 }, '390 x 844': { w: 374, h: 686 } };
console.log('Face da peça em px (largura x altura), com 8 px de margem e 158 px para topo e botões');
for (const f of formacoes) console.log(f.id.padEnd(14), Object.entries(areas).map(([n, a]) => { const e = encaixar(f, a); return `${n}: ${e.w} x ${e.h}`; }).join('   '));

const s = mulberry32(99);
const normal = () => Math.sqrt(-2 * Math.log(1 - s())) * Math.cos(2 * Math.PI * s());
const PX_MM = 160 / 25.4;
console.log('\nToque em peça livre, 320 x 568, 20.000 toques por linha. Desvio do dedo em mm (suposição, ver LEIAME)');
for (const id of ['curta-janela', 'curta-laco', 'curta-pipa', 'curta-balaio', 'media-ilha', 'media-sanfona', 'media-portao', 'media-quintal']) for (const mm of [1.5, 2]) for (const folga of [0, 8, 14]) {
  const f = porId(id), e = encaixar(f, areas['320 x 568']);
  let certo = 0, nada = 0, outra = 0;
  for (let k = 0; k < 200; k++) {
    const t = gerar(f, 9, s), j = jogar(f, t.faces, jogadores.atento, s);
    const resta = restaEm(f, j.historia, Math.floor(s() * j.historia.length * 0.9));
    const l = livres(f, resta);
    for (let v = 0; v < 100; v++) {
      const alvo = l[Math.floor(s() * l.length)], c = e.caixas[alvo];
      const r = escolher(f, e, resta, c.x + e.w / 2 + normal() * mm * PX_MM, c.y + e.h / 2 + normal() * mm * PX_MM, folga);
      if (r === alvo) certo++; else if (r < 0) nada++; else outra++;
    }
  }
  const p = (v) => `${(v / 200).toFixed(1)}%`;
  console.log(`${id.padEnd(13)} peça ${e.w} px, desvio ${mm} mm, folga ${String(folga).padStart(2)} px: certo ${p(certo)}, nada ${p(nada)}, outra peça ${p(outra)}`);
}

console.log('\nSegundo toque, com a primeira peça já escolhida; desvio 2 mm, folga 14 px. "Par" = a peça igual atrai o dedo');
for (const id of ['curta-janela', 'curta-laco', 'curta-pipa', 'curta-balaio', 'media-ilha', 'media-sanfona', 'media-portao', 'media-quintal']) {
  const f = porId(id), e = encaixar(f, areas['320 x 568']);
  let sem = 0, com = 0, troca = 0, n = 0;
  for (let k = 0; k < 200; k++) {
    const t = gerar(f, 9, s), j = jogar(f, t.faces, jogadores.atento, s), resta = restaEm(f, j.historia, Math.floor(s() * j.historia.length * 0.9));
    const ps = pares(f, resta, t.faces), l = livres(f, resta);
    for (let v = 0; v < 100; v++) {
      const [a, b] = ps[Math.floor(s() * ps.length)], c = e.caixas[b];
      const x = c.x + e.w / 2 + normal() * 2 * PX_MM, y = c.y + e.h / 2 + normal() * 2 * PX_MM;
      n++;
      if (escolher(f, e, resta, x, y, 14) === b) sem++;
      if (t.faces[escolherPar(f, e, resta, t.faces, a, x, y, 14)] === t.faces[a]) com++;
      // E quem quer trocar para uma peça diferente, consegue?
      const o = l[Math.floor(s() * l.length)], d = e.caixas[o];
      if (t.faces[o] === t.faces[a] || escolherPar(f, e, resta, t.faces, a, d.x + e.w / 2 + normal() * 2 * PX_MM, d.y + e.h / 2 + normal() * 2 * PX_MM, 14) === o) troca++;
    }
  }
  const p = (v) => `${((100 * v) / n).toFixed(1)}%`;
  console.log(`${id.padEnd(13)} acerta o par: sem atrair ${p(sem)}, atraindo ${p(com)} | trocar de peça de propósito ${p(troca)}`);
}
