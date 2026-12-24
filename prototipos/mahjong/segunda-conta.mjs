/**
 * O primeiro resolvedor, por tentativa de jogada. Ficou como segunda conta independente nos testes: é correto, mas
 * estourava o limite ("não sei") nas mesas grandes, e um aviso de "sem saída" não pode depender disso.
 */
import { livre } from './base.mjs';
import { solta } from './motor.mjs';

const chaveDe = (resta) => {
  let s = '', v = 0;
  for (let i = 0; i < resta.length; i++) { v = v * 2 + resta[i]; if (i % 15 === 14) { s += String.fromCharCode(v); v = 0; } }
  return s + String.fromCharCode(v);
};

/**
 * O resolvedor. Devolve { tem: true, ordem } | { tem: false } | { tem: null } (estourou o limite), e quantas posições olhou.
 * Atalho seguro: se todas as cópias que restam de um desenho estão livres, tira já. Só há dúvida quando um desenho
 * ainda tem 4 peças e só 2 ou 3 estão livres.
 */
export function resolverPorJogadas(f, faces, restaInicial, limite = 20000) {
  const grupos = [];
  faces.forEach((d, i) => { (grupos[d] ??= []).push(i); });
  const vistos = new Set();
  let olhadas = 0, estourou = false;
  const resta = Uint8Array.from(restaInicial);
  const ordem = [];
  const tira = (a, b) => { resta[a] = resta[b] = 0; ordem.push([a, b]); };
  const volta = (ate) => { while (ordem.length > ate) { const [a, b] = ordem.pop(); resta[a] = resta[b] = 1; } };
  // Uma peça igual em cima da outra (direto ou por camadas), restando só as duas: não tem saída.
  const cobre = (i, alvo) => f.acima[i].some((j) => resta[j] && (j === alvo || cobre(j, alvo)));
  const passo = () => {
    const inicio = ordem.length;
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const g of grupos) {
        if (!g) continue;
        const v = g.filter((i) => resta[i]);
        if (v.length && v.every((i) => livre(f, resta, i))) { for (let k = 0; k < v.length; k += 2) tira(v[k], v[k + 1]); mudou = true; }
      }
    }
    if (!resta.includes(1)) return true;
    const chave = chaveDe(resta);
    if (vistos.has(chave)) { volta(inicio); return false; }
    vistos.add(chave);
    if (++olhadas > limite) { estourou = true; volta(inicio); return false; }
    const opcoes = [];
    for (const g of grupos) {
      if (!g) continue;
      const v = g.filter((i) => resta[i]);
      if (v.length === 2 && (cobre(v[0], v[1]) || cobre(v[1], v[0]))) { volta(inicio); return false; }
      const l = v.filter((i) => livre(f, resta, i));
      for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) opcoes.push([l[a], l[b]]);
    }
    opcoes.sort((p, q) => solta(f, resta, q) - solta(f, resta, p));
    for (const [a, b] of opcoes) {
      const antes = ordem.length;
      tira(a, b);
      if (passo()) return true;
      volta(antes);
      if (estourou) break;
    }
    volta(inicio);
    return false;
  };
  if (passo()) return { tem: true, ordem: ordem.slice(), olhadas };
  return { tem: estourou ? null : false, olhadas };
}
