/** Provas do protótipo: node testes.mjs */
import assert from 'node:assert/strict';
import { conferir, livre, livres, mulberry32, pares } from './base.mjs';
import { formacoes } from './formacoes.mjs';
import { ateOndeDava, gerar, jogadores, jogar, rearranjar, resolver, restaEm } from './motor.mjs';
import { montar } from './base.mjs';
import { resolverPorJogadas } from './segunda-conta.mjs';

const s = mulberry32(20261223);
const cheio = (f) => new Uint8Array(f.n).fill(1);
/** Segue uma ordem conferindo cada regra, sem usar o motor. */
function segue(f, faces, resta, ordem) {
  const r = Uint8Array.from(resta);
  const topo = (i) => f.pos.every((q, j) => !r[j] || q.z !== f.pos[i].z + 1 || Math.abs(q.x - f.pos[i].x) >= 2 || Math.abs(q.y - f.pos[i].y) >= 2);
  const lado = (i, d) => f.pos.every((q, j) => !r[j] || q.z !== f.pos[i].z || q.x - f.pos[i].x !== d || Math.abs(q.y - f.pos[i].y) >= 2);
  for (const [a, b] of ordem) {
    assert.ok(a !== b && r[a] && r[b] && faces[a] === faces[b]);
    for (const i of [a, b]) assert.ok(topo(i) && (lado(i, -2) || lado(i, 2)));
    r[a] = r[b] = 0;
  }
  assert.ok(!r.includes(1));
}
/** A segunda conta, sem atalho nenhum: experimenta todos os pares. */
function forcaBruta(f, faces, resta, vistos = new Set()) {
  if (!resta.includes(1)) return true;
  const k = resta.join('');
  if (vistos.has(k)) return false;
  vistos.add(k);
  for (const [a, b] of pares(f, resta, faces)) {
    resta[a] = resta[b] = 0;
    const deu = forcaBruta(f, faces, resta, vistos);
    resta[a] = resta[b] = 1;
    if (deu) return true;
  }
  return false;
}

for (const f of formacoes) assert.deepEqual(conferir(f), []);
let gerados = 0;
for (const f of formacoes) for (const parte of [0, 0.5, 1]) for (let k = 0; k < 300; k++) {
  const t = gerar(f, Math.round((parte * f.n) / 4), s);
  segue(f, t.faces, cheio(f), t.ordem);
  gerados++;
}
console.log(`ok  ${gerados} tabuleiros: a solução do gerador vale, conferida pela regra escrita de outro jeito`);

let nunca = 0;
for (const f of formacoes) for (let k = 0; k < 1500; k++) {
  const t = gerar(f, 0, s);
  assert.ok(jogar(f, t.faces, jogadores.acaso, s).limpou);
  nunca++;
}
console.log(`ok  ${nunca} partidas ao acaso com cada desenho só 2 vezes: nenhuma travou`);

// Resolvedor contra força bruta, em pilhas pequenas ao acaso (com e sem saída).
let com = 0, sem = 0;
for (let k = 0; k < 4000; k++) {
  const pos = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) pos.push({ x: 2 * x, y: 2 * y, z: 0 });
  for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) pos.push({ x: 2 * x + 1, y: 2 * y, z: 1 });
  pos.push({ x: 2, y: 1, z: 2 }, { x: 4, y: 1, z: 2 });
  const f = montar('t', 't', pos);
  const lista = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
  for (let i = 15; i > 0; i--) { const j = Math.floor(s() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
  const faces = Int16Array.from(lista);
  const r = resolver(f, faces, cheio(f));
  assert.equal(r.tem, forcaBruta(f, faces, cheio(f)));
  assert.equal(r.tem, resolverPorJogadas(f, faces, cheio(f)).tem);
  if (r.tem) { segue(f, faces, cheio(f), r.ordem); com++; } else sem++;
}
console.log(`ok  resolvedor = força bruta em ${com + sem} pilhas pequenas (${com} com saída, ${sem} sem)`);

// Em mesas de verdade, no meio de partidas ao acaso: os dois resolvedores concordam sempre que o antigo sabe responder.
let iguais = 0, vivas = 0, soNovo = 0;
for (const f of formacoes) for (let k = 0; k < 250; k++) {
  const t = gerar(f, Math.floor(f.n / 4), s), j = jogar(f, t.faces, jogadores.acaso, s);
  const resta = restaEm(f, j.historia, Math.floor(s() * j.historia.length));
  const a = resolver(f, t.faces, resta), b = resolverPorJogadas(f, t.faces, resta, 3000);
  assert.notEqual(a.tem, null);
  if (a.tem) { segue(f, t.faces, resta, a.ordem); vivas++; }
  if (b.tem === null) { soNovo++; continue; }
  assert.equal(a.tem, b.tem); iguais++;
}
console.log(`ok  resolvedor = segunda conta em ${iguais} posições de mesas inteiras (${vivas} com saída; em ${soNovo} só o novo respondeu)`);

let travadas = 0, mudou = 0;
for (const f of formacoes) for (let k = 0; k < 300; k++) {
  const t = gerar(f, Math.floor(f.n / 4), s);
  const j = jogar(f, t.faces, jogadores.acaso, s);
  if (j.limpou) continue;
  travadas++;
  const v = rearranjar(f, t.faces, j.resta, s);
  segue(f, v.faces, v.resta, v.ordem);
  const conta = (faces, resta) => [...faces].filter((_, i) => resta[i]).sort((a, b) => a - b).join();
  assert.equal(conta(v.faces, v.resta), conta(t.faces, j.resta));
  if (v.mudouDeLugar) mudou++;
  // Peça sem apoio não pode aparecer ao mudar de lugar.
  if (v.mudouDeLugar) for (let i = 0; i < f.n; i++) if (v.resta[i]) for (const b of f.abaixo[i]) assert.ok(v.resta[b]);
  const d = ateOndeDava(f, t.faces, j.historia);
  const r = resolver(f, t.faces, restaEm(f, j.historia, d.jogada));
  assert.ok(d.jogada === 0 || r.tem);
}
console.log(`ok  ${travadas} partidas travadas: rearranjo sempre com saída e com as mesmas peças (${mudou} precisaram mudar de lugar)`);
