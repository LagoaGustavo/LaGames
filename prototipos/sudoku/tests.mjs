// Testes de sanidade: grades válidas, unicidade, e correção das técnicas
// (o avaliador roda com check=true: qualquer eliminação errada lança erro).
import { parse, isCompleteValid, countClues, toStr } from './board.mjs';
import { countSolutions, solve } from './solver.mjs';
import { generateGrid, makePuzzle } from './generator.mjs';
import { grade } from './grader.mjs';
import { mulberry32 } from './rng.mjs';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FALHOU:', msg); } };

// Puzzles conhecidos
const known = {
  // exemplo clássico do artigo "Sudoku" da Wikipédia (fácil)
  wikipedia: '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79',
  // puzzle muito divulgado de Arto Inkala (2012), considerado extremamente difícil
  inkala: '8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..',
  // grade vazia: deve ter >= 2 soluções
  vazio: '.'.repeat(81),
};
for (const [name, s] of Object.entries(known)) {
  const p = parse(s);
  const t0 = performance.now();
  const n = countSolutions(p, 2);
  const ms = performance.now() - t0;
  let extra = '';
  if (n === 1) {
    const { solution } = solve(p);
    ok(isCompleteValid(solution), name + ' solução válida');
    const r = grade(p, { solution, check: true });
    extra = `nível=${r.levelName} técnica=${r.hardest} passos=${r.steps} restam=${r.remainingEmpty}`;
  }
  console.log(`${name.padEnd(10)} pistas=${countClues(p)} soluções(<=2)=${n} ${ms.toFixed(2)}ms ${extra}`);
}

// Aleatórios: gera, reduz, verifica unicidade e corrige técnicas
const rnd = mulberry32(12345);
let byLevel = {};
for (let k = 0; k < 2000; k++) {
  const sol = generateGrid(rnd);
  ok(isCompleteValid(sol), 'grade gerada inválida');
  const { puzzle } = makePuzzle(sol, rnd, { symmetric: k % 2 === 0 });
  ok(countSolutions(puzzle, 2) === 1, 'puzzle sem solução única ' + toStr(puzzle));
  // minimalidade (sem simetria): remover qualquer pista deve gerar >1 solução
  if (k % 2 === 1 && k < 60) {
    for (let i = 0; i < 81; i++) {
      if (!puzzle[i]) continue;
      const v = puzzle[i]; puzzle[i] = 0;
      ok(countSolutions(puzzle, 2) === 2, 'puzzle não é mínimo');
      puzzle[i] = v;
    }
  }
  try {
    grade(puzzle, { solution: sol, check: true, extended: false });
    const r = grade(puzzle, { solution: sol, check: true });
    byLevel[r.levelName] = (byLevel[r.levelName] || 0) + 1;
  } catch (e) {
    fails++;
    console.log('FALHOU técnica:', e.message, toStr(puzzle));
  }
}
console.log('2000 puzzles verificados (técnicas conferidas a cada passo):', byLevel);

// Determinismo: mesma semente -> mesmo puzzle
const a = makePuzzle(generateGrid(mulberry32(7)), mulberry32(8)).puzzle;
const b = makePuzzle(generateGrid(mulberry32(7)), mulberry32(8)).puzzle;
ok(toStr(a) === toStr(b), 'determinismo');

console.log(fails ? `${fails} FALHAS` : 'TODOS OS TESTES PASSARAM');
process.exit(fails ? 1 : 0);
