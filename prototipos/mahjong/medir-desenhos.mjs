/** O par de desenhos mais parecido de cada direção, em cinza e em 39 x 49 px: node medir-desenhos.mjs <node_modules>
 *  Diferença = média quadrática dos tons (0 a 255), depois de um leve borrão. Serve para comparar, não é escala oficial. */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import * as classico from './identidades/classico.mjs';
import * as cordelBase from './identidades/cordel.mjs';
import { desenhos as a } from './identidades/cordel-a.mjs';
import { desenhos as b } from './identidades/cordel-b.mjs';
import * as feira from './identidades/feira.mjs';
const cordel = { ...cordelBase, desenhos: [...cordelBase.desenhos, ...a, ...b] };
const sharp = createRequire(join(process.argv[2], 'x.js'))('sharp');
for (const I of [classico, cordel, feira]) for (const [tema, T] of Object.entries(I.temas)) {
  const fotos = await Promise.all(I.desenhos.map((d) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="156" height="196" viewBox="0 0 64 80" preserveAspectRatio="none"><rect width="64" height="80" fill="${T.face}"/>${d.svg.replace(/var\(--(\w+)\)/g, (_, k) => T[k])}</svg>`)).resize(39, 49, { fit: 'fill' }).blur(0.8).greyscale().raw().toBuffer()));
  const l = [];
  for (let a = 0; a < fotos.length; a++) for (let b = a + 1; b < fotos.length; b++) {
    let q = 0; for (let k = 0; k < fotos[a].length; k++) q += (fotos[a][k] - fotos[b][k]) ** 2;
    l.push([Math.sqrt(q / fotos[a].length), `${I.desenhos[a].nome} e ${I.desenhos[b].nome}`]);
  }
  l.sort((x, y) => x[0] - y[0]);
  console.log(`${I.nome.padEnd(9)} ${tema.padEnd(6)} ${I.desenhos.length} desenhos: ${l.slice(0, 3).map(([v, n]) => `${v.toFixed(0)} (${n})`).join(', ')}`);
}
