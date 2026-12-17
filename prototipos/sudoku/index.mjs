// API do protótipo (base para src/games/sudoku/engine depois).
//   node index.mjs [nivel=3] [semente=42] [simetria=1]  -> gera e imprime um puzzle do nível pedido
// Níveis: 1 Fácil, 2 Médio, 3 Difícil, 4 Especialista, 5 Extremo, 6 Além.
import { pretty, toStr, countClues } from './board.mjs';
import { generateGrid, makePuzzle } from './generator.mjs';
import { grade, LEVELS } from './grader.mjs';
import { mulberry32 } from './rng.mjs';

export { generateGrid, makePuzzle, grade, LEVELS, mulberry32 };
export { countSolutions, solve } from './solver.mjs';

/** Gera puzzles até acertar o nível. Determinístico para a mesma semente. */
export function generateForLevel(level, seed, { symmetric = true, targetClues = 0, maxTries = 500 } = {}) {
  const rnd = mulberry32(seed);
  for (let tries = 1; tries <= maxTries; tries++) {
    const solution = generateGrid(rnd);
    const { puzzle } = makePuzzle(solution, rnd, { symmetric, targetClues });
    const g = grade(puzzle);
    if (g.level === level) return { puzzle, solution, grade: g, tries };
  }
  return null;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const level = +(process.argv[2] || 3), seed = +(process.argv[3] || 42), sym = process.argv[4] !== '0';
  const t0 = performance.now();
  const r = generateForLevel(level, seed, { symmetric: sym });
  const ms = performance.now() - t0;
  if (!r) { console.log('não achou dentro do limite'); process.exit(1); }
  console.log(pretty(r.puzzle));
  console.log(toStr(r.puzzle));
  console.log(`nível ${LEVELS[r.grade.level]} | técnica mais difícil: ${r.grade.hardest} | pistas ${countClues(r.puzzle)} | passos ${r.grade.steps} | tentativas ${r.tries} | ${ms.toFixed(1)} ms`);
  console.log('técnicas usadas:', JSON.stringify(r.grade.counts));
}
