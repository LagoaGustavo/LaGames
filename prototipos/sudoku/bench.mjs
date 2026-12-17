// Benchmarks. Uso: node bench.mjs [N=400] [semente=2026] [seções=A,B1,B2,C,D1,D2,E]
// ATENÇÃO (medido neste notebook): depois de ~3-8 s de carga contínua o Windows rebaixa o
// processo (núcleo de eficiência / limite de energia) e TUDO fica ~4-5x mais lento.
// Por isso cada seção imprime uma calibração (laço aritmético fixo) no início e no fim,
// e o run-all roda cada seção num processo separado com pausa entre elas.
import { parse } from './board.mjs';
import { countSolutions } from './solver.mjs';
import { generateGrid, makePuzzle } from './generator.mjs';
import { grade, LEVELS, TECHNIQUES } from './grader.mjs';
import { mulberry32 } from './rng.mjs';
import { writeFileSync } from 'node:fs';

const N = +(process.argv[2] || 400);
const SEED = +(process.argv[3] || 2026);
const now = () => performance.now();
const stats = (arr) => {
  const a = [...arr].sort((x, y) => x - y);
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  const q = (p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  return { n: a.length, mean, p50: q(0.5), p90: q(0.9), p99: q(0.99), min: a[0], max: a[a.length - 1] };
};
const f = (x, d = 2) => (typeof x === 'number' ? x.toFixed(d) : x);
const fmt = (s, unit = 'ms') => `média ${f(s.mean)}${unit} | p50 ${f(s.p50)} | p90 ${f(s.p90)} | p99 ${f(s.p99)} | máx ${f(s.max)}`;
const SECTIONS = (process.argv[4] || 'A,B1,B2,C,D1,D2,E').split(',');
const results = { N, SEED, node: process.version, sections: SECTIONS, calib: {} };
const has = (s) => SECTIONS.includes(s);

// Calibração: laço fixo; ~22 ms em núcleo rápido, ~95-100 ms quando rebaixado (medido).
function calib() {
  const t = now();
  let x = 0;
  for (let i = 0; i < 5e6; i++) x = (x * 1103515245 + 12345 + i) | 0;
  return +(now() - t + (x & 0) ).toFixed(1);
}
function section(name, fn) {
  if (!has(name)) return;
  const before = calib();
  fn();
  const after = calib();
  results.calib[name] = { before, after };
  console.log(`  (calibração ${name}: antes ${before} ms, depois ${after} ms; ~22 = rápido, ~95 = rebaixado)`);
}

// ---------- aquecimento (JIT) ----------
{
  const r = mulberry32(1);
  for (let k = 0; k < 30; k++) grade(makePuzzle(generateGrid(r), r).puzzle);
}

// ---------- A. grade completa ----------
section('A', () => {
  const rnd = mulberry32(SEED);
  const t = [];
  for (let k = 0; k < 5000; k++) { const t0 = now(); generateGrid(rnd); t.push(now() - t0); }
  results.gridGen = stats(t);
  console.log(`\n[A] Gerar grade completa (5000x): ${fmt(results.gridGen)}`);
});

// ---------- B. puzzles mínimos, com e sem simetria ----------
function runBatch(label, opts, n, seed) {
  const rnd = mulberry32(seed);
  const rows = [];
  for (let k = 0; k < n; k++) {
    const t0 = now();
    const sol = generateGrid(rnd);
    const t1 = now();
    const { puzzle, clues, checks } = makePuzzle(sol, rnd, opts);
    const t2 = now();
    const g = grade(puzzle);
    const t3 = now();
    const gb = grade(puzzle, { extended: false, metrics: false });
    const t4 = now();
    countSolutions(puzzle, 2);
    const t5 = now();
    rows.push({ clues, checks, tGrid: t1 - t0, tReduce: t2 - t1, tGrade: t3 - t2, tCount: t5 - t4, tTotal: t3 - t0, baseLevel: gb.level, baseHardest: gb.solved ? gb.hardest : 'além (travou)', ...g });
  }
  return rows;
}

function summarize(label, rows) {
  const out = { label };
  out.total = stats(rows.map((r) => r.tTotal));
  out.reduce = stats(rows.map((r) => r.tReduce));
  out.grade = stats(rows.map((r) => r.tGrade));
  out.countSol = stats(rows.map((r) => r.tCount));
  out.checks = stats(rows.map((r) => r.checks));
  out.clues = stats(rows.map((r) => r.clues));
  out.levels = {};
  for (let L = 1; L <= 6; L++) {
    const sub = rows.filter((r) => r.level === L);
    if (!sub.length) { out.levels[LEVELS[L]] = { n: 0, pct: 0 }; continue; }
    out.levels[LEVELS[L]] = {
      n: sub.length,
      pct: (100 * sub.length) / rows.length,
      clues: stats(sub.map((r) => r.clues)).mean,
      steps: stats(sub.map((r) => r.steps)).mean,
      singlesAtStart: stats(sub.map((r) => r.singlesAtStart)).mean,
      avgSingles: stats(sub.map((r) => r.avgSingles)).mean,
    };
  }
  out.baseLevels = {};
  for (const r of rows) { const k = LEVELS[r.baseLevel]; out.baseLevels[k] = (out.baseLevels[k] || 0) + 1; }
  out.baseHardest = {};
  for (const r of rows) out.baseHardest[r.baseHardest] = (out.baseHardest[r.baseHardest] || 0) + 1;
  out.hardest = {};
  for (const r of rows) {
    const k = r.solved ? r.hardest : 'além (travou)';
    out.hardest[k] = (out.hardest[k] || 0) + 1;
  }
  // uso de cada técnica (em quantos puzzles aparece ao menos 1x)
  out.techUse = {};
  for (const t of TECHNIQUES) out.techUse[t.id] = rows.filter((r) => r.counts[t.id]).length;
  out.stuckRemaining = rows.filter((r) => !r.solved).length
    ? stats(rows.filter((r) => !r.solved).map((r) => r.remainingEmpty)).mean : 0;

  console.log(`\n[B] ${label} (${rows.length} puzzles)`);
  console.log(`  tempo total (grade+redução+avaliação): ${fmt(out.total)}`);
  console.log(`  só redução:   ${fmt(out.reduce)}  | checagens de unicidade/puzzle: ${f(out.checks.mean, 1)}`);
  console.log(`  só avaliação: ${fmt(out.grade)}`);
  console.log(`  contar soluções (limite 2) no puzzle final: ${fmt(out.countSol)}`);
  console.log(`  pistas: média ${f(out.clues.mean, 1)} | mín ${out.clues.min} | p50 ${out.clues.p50} | máx ${out.clues.max}`);
  console.log('  COM EXTRAS (UR1, coloração, XY-chain):');
  console.log('  nível        n     %    pistas  passos  singlesIni avgSingles');
  for (const [k, v] of Object.entries(out.levels)) {
    console.log(`  ${k.padEnd(12)} ${String(v.n).padStart(4)} ${f(v.pct, 1).padStart(5)}  ${v.n ? f(v.clues, 1).padStart(6) : '     -'}  ${v.n ? f(v.steps, 1).padStart(6) : '     -'}  ${v.n ? f(v.singlesAtStart, 2).padStart(9) : '        -'}  ${v.n ? f(v.avgSingles, 2).padStart(9) : '        -'}`);
  }
  console.log('  SÓ CONJUNTO BÁSICO (16 técnicas) -> níveis:', JSON.stringify(out.baseLevels));
  console.log('  SÓ CONJUNTO BÁSICO -> técnica mais difícil:', JSON.stringify(out.baseHardest));
  console.log('  COM EXTRAS -> técnica mais difícil usada:', JSON.stringify(out.hardest));
  console.log('  puzzles que usam cada técnica:', JSON.stringify(out.techUse));
  if (out.stuckRemaining) console.log(`  quando trava, células vazias restantes (média): ${f(out.stuckRemaining, 1)}`);
  return out;
}

section('B1', () => { results.asym = summarize('Mínimos SEM simetria', runBatch('', { symmetric: false }, N, SEED + 1)); });
section('B2', () => { results.sym = summarize('Mínimos COM simetria 180°', runBatch('', { symmetric: true }, N, SEED + 2)); });

// ---------- C. com alvo de pistas (para antes de ficar mínimo) ----------
section('C', () => {
results.targets = {};
for (const target of [46, 40, 36, 32, 28]) {
  const rows = runBatch('alvo', { symmetric: true, targetClues: target }, 300, SEED + 100 + target);
  const lv = {};
  for (const r of rows) lv[r.levelName] = (lv[r.levelName] || 0) + 1;
  const cl = stats(rows.map((r) => r.clues));
  const tt = stats(rows.map((r) => r.tTotal));
  const ms = stats(rows.map((r) => r.singlesAtStart));
  const as = stats(rows.map((r) => r.avgSingles));
  results.targets[target] = { levels: lv, clues: cl.mean, time: tt.mean, singlesAtStart: ms.mean, avgSingles: as.mean };
  console.log(`\n[C] simetria + alvo ${target} pistas (300x): pistas reais média ${f(cl.mean, 1)} | tempo ${f(tt.mean)}ms | níveis ${JSON.stringify(lv)} | singlesAtStart ${f(ms.mean)} avgSingles ${f(as.mean)}`);
}
});

// ---------- D. gerar até acertar o nível (medido) ----------
results.untilHit = {};
for (const [sec, label, opts] of [['D1', 'sem simetria', { symmetric: false }], ['D2', 'com simetria', { symmetric: true }]]) section(sec, () => {
  results.untilHit[label] = {};
  console.log(`\n[D] Gerar até acertar o nível (${label}), 40 buscas por nível, limite 2000 tentativas/busca`);
  const rnd = mulberry32(SEED + (opts.symmetric ? 900 : 800));
  for (let L = 1; L <= 6; L++) {
    const times = [], tries = [];
    for (let s = 0; s < 40; s++) {
      const t0 = now();
      let k = 0;
      while (k < 2000) {
        k++;
        const { puzzle } = makePuzzle(generateGrid(rnd), rnd, opts);
        if (grade(puzzle, { metrics: false }).level === L) break;
      }
      times.push(now() - t0); tries.push(k);
    }
    const st = stats(times), sk = stats(tries);
    results.untilHit[label][LEVELS[L]] = { time: st, tries: sk };
    console.log(`  ${LEVELS[L].padEnd(12)} tentativas média ${f(sk.mean, 1)} (máx ${sk.max}) | tempo ${fmt(st)}`);
  }
});

// ---------- E. solver em puzzle "famoso" difícil ----------
section('E', () => {
  const p = parse('8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..');
  const t = [];
  for (let k = 0; k < 200; k++) { const t0 = now(); countSolutions(p, 2); t.push(now() - t0); }
  results.inkala = stats(t);
  console.log(`\n[E] countSolutions no puzzle de Arto Inkala (200x): ${fmt(results.inkala)}`);
});

const outName = `results-${SECTIONS.join("_")}-n${N}-s${SEED}.json`;
writeFileSync(new URL('./' + outName, import.meta.url), JSON.stringify(results, null, 2));
console.log(`\nresultados salvos em ${outName}`);
