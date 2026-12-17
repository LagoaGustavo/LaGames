// 1) Grade completa aleatória (backtracking + bitmask + ordem aleatória de dígitos)
// 2) Puzzle: remove pistas mantendo solução única (opcional simetria 180°)
import { ALL, ROW, COL, BOX, POP, bitToDigit, countClues } from './board.mjs';
import { countSolutions } from './solver.mjs';
import { shuffle } from './rng.mjs';

export function generateGrid(rnd) {
  const g = new Int8Array(81);
  const rows = new Int32Array(9), cols = new Int32Array(9), boxes = new Int32Array(9);
  const empties = new Int32Array(81);
  for (let i = 0; i < 81; i++) empties[i] = i;
  const digits = new Int32Array(9);

  function rec(k) {
    if (k === 81) return true;
    let bestK = -1, bestMask = 0, bestCnt = 10;
    for (let t = k; t < 81; t++) {
      const i = empties[t];
      const m = ALL & ~(rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]);
      const c = POP[m];
      // desempate aleatório para não favorecer sempre as mesmas células
      if (c < bestCnt || (c === bestCnt && rnd() < 0.5)) {
        bestCnt = c; bestK = t; bestMask = m;
        if (c === 0) return false;
      }
    }
    const tmp = empties[k]; empties[k] = empties[bestK]; empties[bestK] = tmp;
    const i = empties[k], r = ROW[i], c = COL[i], bx = BOX[i];
    // dígitos candidatos em ordem aleatória
    let nd = 0, m = bestMask;
    while (m) { const b = m & -m; m ^= b; digits[nd++] = b; }
    const local = Array.from(digits.subarray(0, nd));
    shuffle(local, rnd);
    for (const b of local) {
      g[i] = bitToDigit(b);
      rows[r] |= b; cols[c] |= b; boxes[bx] |= b;
      if (rec(k + 1)) return true;
      rows[r] ^= b; cols[c] ^= b; boxes[bx] ^= b;
    }
    g[i] = 0;
    empties[bestK] = empties[k]; empties[k] = tmp;
    return false;
  }

  if (!rec(0)) throw new Error('falha ao gerar grade (não deveria acontecer)');
  return g;
}

/**
 * Remove pistas de `solution` em ordem aleatória. Cada remoção só é aceita se o
 * puzzle continuar com solução única. Sem alvo, o resultado é MÍNIMO (nenhuma pista
 * pode ser removida sozinha; com simetria: nenhum PAR simétrico pode ser removido).
 * Opções: symmetric (180°), targetClues (para quando chegar nesse nº de pistas).
 */
export function makePuzzle(solution, rnd, { symmetric = false, targetClues = 0 } = {}) {
  const puzzle = Int8Array.from(solution);
  const groups = [];
  if (symmetric) {
    for (let i = 0; i <= 40; i++) groups.push(i === 40 ? [40] : [i, 80 - i]);
  } else {
    for (let i = 0; i < 81; i++) groups.push([i]);
  }
  shuffle(groups, rnd);
  let clues = 81, checks = 0;
  for (const grp of groups) {
    if (targetClues && clues - grp.length < targetClues) continue;
    for (const i of grp) puzzle[i] = 0;
    checks++;
    if (countSolutions(puzzle, 2) !== 1) {
      for (const i of grp) puzzle[i] = solution[i];
    } else {
      clues -= grp.length;
      if (targetClues && clues <= targetClues) break;
    }
  }
  return { puzzle, clues: countClues(puzzle), checks };
}
