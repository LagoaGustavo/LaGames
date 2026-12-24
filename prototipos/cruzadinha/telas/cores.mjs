// As cores da Ciranda, uma vez só: a página usa e este arquivo confere o contraste. [claro, escuro]
export const CORES = {
  fundo: ['#fbf6f1', '#1a1220'],
  sup: ['#ffffff', '#281d30'],
  tinta: ['#2c1a33', '#f8eef7'],
  suave: ['#685670', '#c0afc7'],
  borda: ['#8f7d97', '#86749a'],
  braco: ['#ead7cc', '#46344f'],
  ok: ['#f8d5e2', '#642749'],
  'ok-t': ['#6d0f38', '#ffe6f0'],
  fio: ['#b26a00', '#ffc247'],
  toque: ['#ffefca', '#4b3a17'],
  acao: ['#a81e57', '#ff8ab8'],
  'acao-t': ['#ffffff', '#2c0a1b'],
  ouro: ['#f2b134', '#ffc247'],
}
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
if (process.argv[1]?.endsWith('cores.mjs')) {
  const pares = [['tinta', 'fundo', 4.5], ['tinta', 'sup', 4.5], ['suave', 'fundo', 4.5], ['suave', 'sup', 4.5], ['ok-t', 'ok', 4.5], ['tinta', 'toque', 4.5], ['acao-t', 'acao', 4.5], ['acao', 'fundo', 4.5], ['borda', 'fundo', 3], ['borda', 'sup', 3], ['fio', 'fundo', 3], ['fio', 'toque', 3]]
  let mal = 0
  for (const [a, b, min] of pares) for (const t of [0, 1]) { const c = contraste(CORES[a][t], CORES[b][t]); if (c < min) mal++; console.log(`${c < min ? 'FALTA' : 'ok   '} ${['claro ', 'escuro'][t]} ${a} sobre ${b}: ${c.toFixed(1)} (mínimo ${min})`) }
  process.exitCode = mal ? 1 : 0
}
