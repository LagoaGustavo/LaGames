// Avaliador de dificuldade por técnicas humanas.
// Sempre aplica a técnica MAIS SIMPLES disponível (ordem = nota estilo Sudoku Explainer),
// registra a mais difícil usada, quantos passos e quantas vezes cada técnica foi usada.
// Se nenhuma técnica implementada avança -> "além" (precisa de cadeias, coloração, etc.).
import { UNITS, PEERS, IS_PEER, POP, ROW, COL, BOX, ALL, bitToDigit } from './board.mjs';

// ---------- estado ----------
function makeState(puzzle) {
  const g = Int8Array.from(puzzle);
  const cand = new Uint16Array(81);
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue;
    let used = 0;
    for (const p of PEERS[i]) if (g[p]) used |= 1 << (g[p] - 1);
    cand[i] = ALL & ~used;
  }
  let empty = 0;
  for (let i = 0; i < 81; i++) if (!g[i]) empty++;
  return { g, cand, empty };
}

function place(S, i, d) {
  S.g[i] = d; S.cand[i] = 0; S.empty--;
  const nb = ~(1 << (d - 1));
  for (const p of PEERS[i]) S.cand[p] &= nb;
}

// remove bits `mask` da célula i; devolve true se mudou
function elim(S, i, mask) {
  if (S.g[i] || !(S.cand[i] & mask)) return false;
  S.cand[i] &= ~mask;
  return true;
}

// combinações de tamanho n de `arr`; fn devolve true para parar
function combos(arr, n, fn, start = 0, acc = []) {
  if (acc.length === n) return fn(acc);
  for (let i = start; i <= arr.length - (n - acc.length); i++) {
    acc.push(arr[i]);
    if (combos(arr, n, fn, i + 1, acc)) { acc.pop(); return true; }
    acc.pop();
  }
  return false;
}

// ---------- técnicas ----------
function hiddenSingle(S, from, to) {
  for (let u = from; u < to; u++) {
    const unit = UNITS[u];
    for (let d = 1; d <= 9; d++) {
      const b = 1 << (d - 1);
      let cnt = 0, last = -1;
      for (const i of unit) if (S.cand[i] & b) { cnt++; last = i; if (cnt > 1) break; }
      if (cnt === 1) { place(S, last, d); return true; }
    }
  }
  return false;
}
const hiddenSingleBox = (S) => hiddenSingle(S, 18, 27);
const hiddenSingleLine = (S) => hiddenSingle(S, 0, 18);

function nakedSingle(S) {
  for (let i = 0; i < 81; i++) {
    if (!S.g[i] && POP[S.cand[i]] === 1) { place(S, i, bitToDigit(S.cand[i])); return true; }
  }
  return false;
}

// Pointing: num bloco, o dígito só aparece numa linha/coluna -> elimina do resto da linha/coluna
function pointing(S) {
  for (let u = 18; u < 27; u++) {
    const box = u - 18;
    for (let d = 1; d <= 9; d++) {
      const b = 1 << (d - 1);
      let rows = 0, cols = 0, cnt = 0;
      for (const i of UNITS[u]) if (S.cand[i] & b) { rows |= 1 << ROW[i]; cols |= 1 << COL[i]; cnt++; }
      if (cnt < 2) continue;
      let changed = false;
      if (POP[rows] === 1) {
        const r = 31 - Math.clz32(rows);
        for (const i of UNITS[r]) if (BOX[i] !== box) changed = elim(S, i, b) || changed;
      }
      if (POP[cols] === 1) {
        const c = 31 - Math.clz32(cols);
        for (const i of UNITS[9 + c]) if (BOX[i] !== box) changed = elim(S, i, b) || changed;
      }
      if (changed) return true;
    }
  }
  return false;
}

// Claiming (box/line reduction): numa linha/coluna, o dígito só aparece num bloco
function claiming(S) {
  for (let u = 0; u < 18; u++) {
    for (let d = 1; d <= 9; d++) {
      const b = 1 << (d - 1);
      let boxes = 0, cnt = 0;
      for (const i of UNITS[u]) if (S.cand[i] & b) { boxes |= 1 << BOX[i]; cnt++; }
      if (cnt < 2 || POP[boxes] !== 1) continue;
      const bx = 31 - Math.clz32(boxes);
      let changed = false;
      const inLine = u < 9 ? (i) => ROW[i] === u : (i) => COL[i] === u - 9;
      for (const i of UNITS[18 + bx]) if (!inLine(i)) changed = elim(S, i, b) || changed;
      if (changed) return true;
    }
  }
  return false;
}

// Subconjunto nu (par/trio/quadra): n células da unidade cuja união tem n dígitos
function nakedSubset(n) {
  return (S) => {
    for (const unit of UNITS) {
      const cells = unit.filter((i) => !S.g[i] && POP[S.cand[i]] >= 2 && POP[S.cand[i]] <= n);
      if (cells.length < n) continue;
      const found = combos(cells, n, (sel) => {
        let uni = 0;
        for (const i of sel) uni |= S.cand[i];
        if (POP[uni] !== n) return false;
        let changed = false;
        for (const i of unit) if (!sel.includes(i)) changed = elim(S, i, uni) || changed;
        return changed;
      });
      if (found) return true;
    }
    return false;
  };
}

// Subconjunto escondido: n dígitos que só aparecem nas mesmas n células da unidade
function hiddenSubset(n) {
  return (S) => {
    for (const unit of UNITS) {
      const pos = new Int32Array(10);
      const digits = [];
      for (let d = 1; d <= 9; d++) {
        const b = 1 << (d - 1);
        let m = 0;
        for (let k = 0; k < 9; k++) if (S.cand[unit[k]] & b) m |= 1 << k;
        pos[d] = m;
        if (POP[m] >= 2 && POP[m] <= n) digits.push(d);
      }
      if (digits.length < n) continue;
      const found = combos(digits, n, (sel) => {
        let uni = 0, dmask = 0;
        for (const d of sel) { uni |= pos[d]; dmask |= 1 << (d - 1); }
        if (POP[uni] !== n) return false;
        let changed = false;
        for (let k = 0; k < 9; k++) if (uni & (1 << k)) changed = elim(S, unit[k], ALL & ~dmask) || changed;
        return changed;
      });
      if (found) return true;
    }
    return false;
  };
}

// Peixes: X-Wing (2), Swordfish (3), Jellyfish (4)
function fish(n) {
  return (S) => {
    for (let d = 1; d <= 9; d++) {
      const b = 1 << (d - 1);
      for (const byRow of [true, false]) {
        const lines = [], masks = new Int32Array(9);
        for (let L = 0; L < 9; L++) {
          let m = 0;
          for (let x = 0; x < 9; x++) {
            const i = byRow ? L * 9 + x : x * 9 + L;
            if (S.cand[i] & b) m |= 1 << x;
          }
          masks[L] = m;
          if (POP[m] >= 2 && POP[m] <= n) lines.push(L);
        }
        if (lines.length < n) continue;
        const found = combos(lines, n, (sel) => {
          let uni = 0;
          for (const L of sel) uni |= masks[L];
          if (POP[uni] !== n) return false;
          let changed = false;
          for (let x = 0; x < 9; x++) {
            if (!(uni & (1 << x))) continue;
            for (let L = 0; L < 9; L++) {
              if (sel.includes(L)) continue;
              const i = byRow ? L * 9 + x : x * 9 + L;
              changed = elim(S, i, b) || changed;
            }
          }
          return changed;
        });
        if (found) return true;
      }
    }
    return false;
  };
}

// XY-Wing: pivô {a,b}; pinças {a,c} e {b,c} que veem o pivô -> remove c de quem vê as duas pinças
function xyWing(S) {
  for (let pv = 0; pv < 81; pv++) {
    const pm = S.cand[pv];
    if (S.g[pv] || POP[pm] !== 2) continue;
    const bis = PEERS[pv].filter((p) => !S.g[p] && POP[S.cand[p]] === 2 && POP[S.cand[p] & pm] === 1);
    for (let x = 0; x < bis.length; x++) {
      for (let y = x + 1; y < bis.length; y++) {
        const p1 = bis[x], p2 = bis[y];
        const m1 = S.cand[p1], m2 = S.cand[p2];
        if ((m1 & pm) === (m2 & pm)) continue;     // precisam compartilhar dígitos diferentes do pivô
        const c = m1 & ~pm;
        if (c !== (m2 & ~pm)) continue;            // mesmo dígito "c" nas duas pinças
        let changed = false;
        for (let i = 0; i < 81; i++) {
          if (i === p1 || i === p2 || i === pv) continue;
          if (IS_PEER[i * 81 + p1] && IS_PEER[i * 81 + p2]) changed = elim(S, i, c) || changed;
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// XYZ-Wing: pivô {a,b,c}; pinças {a,c} e {b,c} -> remove c de quem vê pivô e as duas pinças
function xyzWing(S) {
  for (let pv = 0; pv < 81; pv++) {
    const pm = S.cand[pv];
    if (S.g[pv] || POP[pm] !== 3) continue;
    const bis = PEERS[pv].filter((p) => !S.g[p] && POP[S.cand[p]] === 2 && (S.cand[p] & ~pm) === 0);
    for (let x = 0; x < bis.length; x++) {
      for (let y = x + 1; y < bis.length; y++) {
        const p1 = bis[x], p2 = bis[y];
        const m1 = S.cand[p1], m2 = S.cand[p2];
        if (m1 === m2 || (m1 | m2) !== pm) continue;
        const z = m1 & m2;
        let changed = false;
        for (let i = 0; i < 81; i++) {
          if (i === p1 || i === p2 || i === pv) continue;
          if (IS_PEER[i * 81 + pv] && IS_PEER[i * 81 + p1] && IS_PEER[i * 81 + p2]) changed = elim(S, i, z) || changed;
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// ---------- técnicas extras (nível "Extremo") ----------

// Retângulo único tipo 1: 4 células em 2 linhas x 2 colunas x 2 blocos; três são {a,b}
// -> a quarta não pode ser a nem b (senão haveria 2 soluções). Só vale com solução única.
function uniqueRect1(S) {
  for (let r1 = 0; r1 < 9; r1++) for (let r2 = r1 + 1; r2 < 9; r2++) {
    const sameBand = ((r1 / 3) | 0) === ((r2 / 3) | 0);
    for (let c1 = 0; c1 < 9; c1++) for (let c2 = c1 + 1; c2 < 9; c2++) {
      const sameStack = ((c1 / 3) | 0) === ((c2 / 3) | 0);
      if (sameBand === sameStack) continue; // precisa ocupar exatamente 2 blocos
      const cells = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
      if (cells.some((i) => S.g[i])) continue;
      const bv = cells.filter((i) => POP[S.cand[i]] === 2);
      if (bv.length !== 3) continue;
      const m = S.cand[bv[0]];
      if (S.cand[bv[1]] !== m || S.cand[bv[2]] !== m) continue;
      const other = cells.find((i) => !bv.includes(i));
      if ((S.cand[other] & m) === m && elim(S, other, m)) return true;
    }
  }
  return false;
}

// Coloração simples: para um dígito, liga células "conjugadas" (únicas 2 da unidade)
// e pinta em 2 cores. Cor que se vê -> cor falsa. Célula que vê as 2 cores -> elimina.
function simpleColoring(S) {
  for (let d = 1; d <= 9; d++) {
    const b = 1 << (d - 1);
    const adj = Array.from({ length: 81 }, () => []);
    for (const unit of UNITS) {
      const cs = unit.filter((i) => S.cand[i] & b);
      if (cs.length === 2) { adj[cs[0]].push(cs[1]); adj[cs[1]].push(cs[0]); }
    }
    const color = new Int8Array(81).fill(-1);
    for (let s = 0; s < 81; s++) {
      if (color[s] !== -1 || !adj[s].length) continue;
      const comp = [s]; color[s] = 0;
      for (let q = 0; q < comp.length; q++) {
        const x = comp[q];
        for (const y of adj[x]) if (color[y] === -1) { color[y] = 1 - color[x]; comp.push(y); }
      }
      if (comp.length < 3) continue;
      // wrap: duas células da mesma cor se veem
      for (let c = 0; c < 2; c++) {
        const same = comp.filter((i) => color[i] === c);
        let clash = false;
        for (let x = 0; x < same.length && !clash; x++)
          for (let y = x + 1; y < same.length; y++) if (IS_PEER[same[x] * 81 + same[y]]) { clash = true; break; }
        if (clash) {
          let changed = false;
          for (const i of same) changed = elim(S, i, b) || changed;
          if (changed) return true;
        }
      }
      // trap: célula fora da componente vê as duas cores
      const A = comp.filter((i) => color[i] === 0), B = comp.filter((i) => color[i] === 1);
      let changed = false;
      for (let i = 0; i < 81; i++) {
        if (!(S.cand[i] & b) || comp.includes(i)) continue;
        if (A.some((a) => IS_PEER[i * 81 + a]) && B.some((x) => IS_PEER[i * 81 + x])) changed = elim(S, i, b) || changed;
      }
      if (changed) return true;
    }
  }
  return false;
}

// XY-Chain: cadeia de células bivalor; se a ponta inicial não for x, a final é x.
// Quem vê as duas pontas não pode ser x. (XY-Wing é o caso de 3 células.)
function xyChain(S) {
  for (let s = 0; s < 81; s++) {
    if (S.g[s] || POP[S.cand[s]] !== 2) continue;
    for (const xb of [S.cand[s] & -S.cand[s], S.cand[s] & (S.cand[s] - 1)]) {
      // estado: (célula, dígito "verdadeiro" nela se s != x)
      const seen = new Set();
      let frontier = [[s, S.cand[s] & ~xb]];
      for (let depth = 0; depth < 12 && frontier.length; depth++) {
        const next = [];
        for (const [cur, on] of frontier) {
          for (const n of PEERS[cur]) {
            if (S.g[n] || POP[S.cand[n]] !== 2 || !(S.cand[n] & on) || n === s) continue;
            const nOn = S.cand[n] & ~on;
            const key = n * 16 + bitToDigit(nOn);
            if (seen.has(key)) continue;
            seen.add(key);
            if (nOn === xb) {
              let changed = false;
              for (let i = 0; i < 81; i++) {
                if (i === s || i === n) continue;
                if (IS_PEER[i * 81 + s] && IS_PEER[i * 81 + n]) changed = elim(S, i, xb) || changed;
              }
              if (changed) return true;
            }
            next.push([n, nOn]);
          }
        }
        frontier = next;
      }
    }
  }
  return false;
}

// ---------- tabela de técnicas (ordem = mais simples primeiro) ----------
// `se` = nota aproximada do Sudoku Explainer (null = sem equivalente direto);
// `nivel` = faixa proposta para o jogo. A "mais difícil" é a de maior posição na tabela.
export const LEVELS = ['', 'Fácil', 'Médio', 'Difícil', 'Especialista', 'Extremo', 'Além'];
export const BASE_COUNT = 16; // as 16 primeiras = conjunto pedido; depois vêm as extras
export const TECHNIQUES = [
  { id: 'hiddenSingleBox', nome: 'Único escondido (bloco)', se: 1.2, nivel: 1, fn: hiddenSingleBox },
  { id: 'hiddenSingleLine', nome: 'Único escondido (linha/coluna)', se: 1.5, nivel: 1, fn: hiddenSingleLine },
  { id: 'nakedSingle', nome: 'Único nu (só cabe 1 número)', se: 2.3, nivel: 1, fn: nakedSingle },
  { id: 'pointing', nome: 'Candidatos travados (pointing)', se: 2.6, nivel: 2, fn: pointing },
  { id: 'claiming', nome: 'Candidatos travados (claiming)', se: 2.8, nivel: 2, fn: claiming },
  { id: 'nakedPair', nome: 'Par nu', se: 3.0, nivel: 3, fn: nakedSubset(2) },
  { id: 'xWing', nome: 'X-Wing', se: 3.2, nivel: 4, fn: fish(2) },
  { id: 'hiddenPair', nome: 'Par escondido', se: 3.4, nivel: 3, fn: hiddenSubset(2) },
  { id: 'nakedTriple', nome: 'Trio nu', se: 3.6, nivel: 3, fn: nakedSubset(3) },
  { id: 'swordfish', nome: 'Swordfish', se: 3.8, nivel: 4, fn: fish(3) },
  { id: 'hiddenTriple', nome: 'Trio escondido', se: 4.0, nivel: 3, fn: hiddenSubset(3) },
  { id: 'xyWing', nome: 'XY-Wing', se: 4.2, nivel: 4, fn: xyWing },
  { id: 'xyzWing', nome: 'XYZ-Wing', se: 4.4, nivel: 4, fn: xyzWing },
  { id: 'nakedQuad', nome: 'Quadra nua', se: 5.0, nivel: 4, fn: nakedSubset(4) },
  { id: 'jellyfish', nome: 'Jellyfish', se: 5.2, nivel: 4, fn: fish(4) },
  { id: 'hiddenQuad', nome: 'Quadra escondida', se: 5.4, nivel: 4, fn: hiddenSubset(4) },
  { id: 'uniqueRect1', nome: 'Retângulo único (tipo 1)', se: 4.5, nivel: 5, fn: uniqueRect1 },
  { id: 'simpleColoring', nome: 'Coloração simples', se: null, nivel: 5, fn: simpleColoring },
  { id: 'xyChain', nome: 'XY-Chain', se: null, nivel: 5, fn: xyChain },
];
TECHNIQUES.forEach((t, k) => (t.ordem = k));

// Quantas células têm um "single" disponível agora (mede "folga" do jogador).
function singlesAvailable(S) {
  const seen = new Uint8Array(81);
  let n = 0;
  for (let i = 0; i < 81; i++) if (!S.g[i] && POP[S.cand[i]] === 1) { seen[i] = 1; n++; }
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const b = 1 << (d - 1);
      let cnt = 0, last = -1;
      for (const i of unit) if (S.cand[i] & b) { cnt++; last = i; if (cnt > 1) break; }
      if (cnt === 1 && !seen[last]) { seen[last] = 1; n++; }
    }
  }
  return n;
}

/**
 * grade(puzzle, { solution, check })
 *  - solution + check=true: confere a cada passo que nenhuma eliminação removeu o dígito certo
 *    (prova de que as técnicas estão corretas).
 */
export function grade(puzzle, { solution = null, check = false, metrics = true, extended = true } = {}) {
  const techs = extended ? TECHNIQUES : TECHNIQUES.slice(0, BASE_COUNT);
  const S = makeState(puzzle);
  const counts = {};
  let steps = 0, hardest = null, sumSingles = 0, singlesAtStart = -1, singleSteps = 0, maxNivel = 1;
  while (S.empty > 0) {
    for (let i = 0; i < 81; i++) if (!S.g[i] && !S.cand[i]) return { error: 'contradição' };
    if (metrics) {
      const a = singlesAvailable(S);
      if (singlesAtStart < 0) singlesAtStart = a;
      if (a > 0) { sumSingles += a; singleSteps++; }
    }
    let used = null;
    for (const t of techs) {
      if (t.fn(S)) { used = t; break; }
    }
    if (!used) break;
    steps++;
    counts[used.id] = (counts[used.id] || 0) + 1;
    if (!hardest || used.ordem > hardest.ordem) hardest = used;
    if (used.nivel > maxNivel) maxNivel = used.nivel; // nível = o MAIOR nível entre as técnicas usadas
    if (check && solution) {
      for (let i = 0; i < 81; i++) {
        if (S.g[i] && S.g[i] !== solution[i]) throw new Error(`${used.id} colocou dígito errado`);
        if (!S.g[i] && !(S.cand[i] & (1 << (solution[i] - 1)))) throw new Error(`${used.id} eliminou o dígito certo`);
      }
    }
  }
  const solved = S.empty === 0;
  const level = !solved ? 6 : maxNivel;
  return {
    solved,
    level,
    levelName: LEVELS[level],
    hardest: hardest ? hardest.id : null,
    hardestSE: hardest ? hardest.se : 0,
    steps,
    counts,
    remainingEmpty: S.empty,
    singlesAtStart: Math.max(0, singlesAtStart),
    avgSingles: singleSteps ? sumSingles / singleSteps : 0,
  };
}
