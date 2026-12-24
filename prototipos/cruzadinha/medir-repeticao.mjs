// Quanto uma palavra volta em 100 partidas seguidas do jogo livre: ao acaso, e com a memória das últimas 100.
import { readFileSync } from 'node:fs'
import { escolherRoda, gerar, rodas, sorteio } from './gerador.mjs'
const ler = (n) => readFileSync(new URL(`privado/${n}`, import.meta.url), 'utf8')
const todas = rodas(ler('grade-final.txt').trim().split('\n')), tabela = JSON.parse(ler('rodas.json'))
for (const [n, q] of [[5, 4], [5, 8], [6, 6], [6, 8], [6, 12], [7, 8], [7, 12]]) for (const memoria of [false, true]) {
  const servem = todas.filter((r) => r.letras.length === n && tabela[r.letras] >= q), N = Math.min(100, servem.length), res = []
  let ms = 0, pior = 0, falhas = 0
  for (let s = 0; s < 5; s++) {
    let fila = sorteio(s + 1).embaralha([...servem]); const vistas = new Map()
    for (let i = 0; i < N; i++) {
      const t = performance.now(), roda = memoria ? escolherRoda(fila, q, vistas) : fila[0]
      let f = null; for (let k = 0; k < 5 && !f; k++) f = gerar(roda, q, s * 1000 + i + k * 7919, memoria ? { vistas } : {})
      const d = performance.now() - t; ms += d; pior = Math.max(pior, d); fila = fila.filter((x) => x !== roda)
      if (!f) { falhas++; continue }
      for (const { p } of f.palavras) vistas.set(p, (vistas.get(p) ?? 0) + 1)
    }
    const v = [...vistas.values()], total = v.reduce((a, b) => a + b, 0); res.push([Math.max(...v), ((total - v.length) / total) * 100])
  }
  const m = (k) => (res.reduce((a, x) => a + x[k], 0) / res.length).toFixed(1)
  console.log(`${n} letras, ${q} palavras, ${memoria ? 'com memória' : 'ao acaso   '}: a que mais volta aparece ${m(0)} vezes em ${N} partidas; ${m(1)}% já tinham saído; ${(ms / 5 / N).toFixed(1)} ms, pior ${pior.toFixed(1)}; falhas ${falhas}`)
}
