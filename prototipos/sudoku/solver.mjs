// Contador de soluções por backtracking com bitmasks.
// Heurística MRV: sempre ramifica na célula vazia com menos candidatos.
// Para em `limit` soluções (limit = 2 basta para provar unicidade).
import { ALL, ROW, COL, BOX, POP, bitToDigit } from './board.mjs';

export function countSolutions(grid, limit = 2, out = null) {
  const g = Int8Array.from(grid);
  const rows = new Int32Array(9), cols = new Int32Array(9), boxes = new Int32Array(9);
  const empties = new Int32Array(81);
  let n = 0;
  for (let i = 0; i < 81; i++) {
    const v = g[i];
    if (!v) { empties[n++] = i; continue; }
    const b = 1 << (v - 1);
    if ((rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & b) return 0; // pistas em conflito
    rows[ROW[i]] |= b; cols[COL[i]] |= b; boxes[BOX[i]] |= b;
  }
  let count = 0;

  function rec(k) {
    if (k === n) {
      count++;
      if (out && count === 1) out.set(g);
      return;
    }
    // MRV: escolhe a célula com menos candidatos entre empties[k..n)
    let bestK = -1, bestMask = 0, bestCnt = 10;
    for (let t = k; t < n; t++) {
      const i = empties[t];
      const m = ALL & ~(rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]);
      const c = POP[m];
      if (c < bestCnt) {
        bestCnt = c; bestK = t; bestMask = m;
        if (c <= 1) break;
      }
    }
    if (bestCnt === 0) return; // beco sem saída
    const tmp = empties[k]; empties[k] = empties[bestK]; empties[bestK] = tmp;
    const i = empties[k], r = ROW[i], c = COL[i], bx = BOX[i];
    let m = bestMask;
    while (m) {
      const b = m & -m; m ^= b;
      g[i] = bitToDigit(b);
      rows[r] |= b; cols[c] |= b; boxes[bx] |= b;
      rec(k + 1);
      rows[r] ^= b; cols[c] ^= b; boxes[bx] ^= b;
      if (count >= limit) break;
    }
    g[i] = 0;
    empties[bestK] = empties[k]; empties[k] = tmp;
  }

  rec(0);
  return count;
}

export function solve(grid) {
  const out = new Int8Array(81);
  const n = countSolutions(grid, 2, out);
  return { count: n, solution: n >= 1 ? out : null };
}
