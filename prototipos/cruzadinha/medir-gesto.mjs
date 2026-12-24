// Dedo simulado: mira cada letra com erro, corta as curvas, às vezes para e treme. Os erros são escolha nossa:
// serve para comparar regras, não para prever o acerto de uma pessoa.
import assert from 'node:assert'
import { areas, candidata, centros, comecar, mover, soltar } from './gesto.mjs'
import { sorteio } from './gerador.mjs'

const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const vai = (n, raio, pts) => { const cs = centros(n, raio); return pts(cs).slice(1).reduce(mover, comecar(cs, areas(n, raio), pts(cs)[0])) }

// ---- regras, em todas as rodas
let testes = 0
const igual = (a, b, m) => { assert.deepEqual(a, b, m); testes++ }
for (const n of [5, 6, 7]) for (const raio of [74, 86, 98, 112]) {
  const v = (p) => vai(n, raio, p)
  igual(soltar(v((c) => [c[0], c[3], c[1]])), [0, 3, 1])
  igual(soltar(v((c) => [c[0], c[2], c[0]])), [0], 'voltar tira a última')
  igual(soltar(v((c) => [c[0], c[2], c[4], c[0]])), [0, 2, 4], 'letra do meio do traço não repete')
  igual(soltar(v((c) => [c[0], [c[0][0] + 5, c[0][1]], c[0]])), [0], 'tremer não faz nada')
  igual(soltar(v((c) => [c[0], c[1], c[2]])), [0, 1, 2], 'vizinhas')
  igual(comecar(centros(n, raio), areas(n, raio), [0, 0]), null, 'centro não começa')
  // Soltar nunca muda a palavra sem mostrar: o que entra é a candidata, e nada sai.
  const g = v((c) => [c[1], c[2], [c[2][0] + (c[1][0] - c[2][0]) * 0.6, c[2][1] + (c[1][1] - c[2][1]) * 0.6]])
  assert(soltar(g).length >= g.traco.length); testes++
}
console.log(`Regras do gesto: ${testes} de ${testes}, com 5, 6 e 7 letras em 4 tamanhos de roda`)

// ---- a regra simples, para comparar: encostou no raio de captura, pegou
const simples = (cs, cap, pts) => {
  let traco = [cs.findIndex((c) => longe(c, pts[0]) <= 36)], em = traco[0]
  if (em < 0) return []
  for (let k = 1; k < pts.length; k++) {
    const [a, b] = [pts[k - 1], pts[k]], n = Math.max(1, Math.ceil(longe(a, b) / 3))
    for (let j = 1; j <= n; j++) {
      const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], i = cs.findIndex((c) => longe(c, p) <= cap)
      if (i === em) continue
      em = i
      if (i < 0) continue
      if (traco.length > 1 && traco[traco.length - 2] === i) traco = traco.slice(0, -1)
      else if (!traco.includes(i)) traco = [...traco, i]
    }
  }
  return traco
}

function dedo(r, cs, alvo, { erro, pressa, passo, tremor, pausa }) {
  const u = () => (r.ate(1e6) + 0.5) / 1e6, normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u())
  const pts = alvo.map((i) => [cs[i][0] + normal() * erro, cs[i][1] + normal() * erro]), fino = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(2, Math.round(longe(a, b) / 2))
    for (let k = 1; k <= n; k++) fino.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  const j = Math.round(pressa * 4)
  const liso = fino.map((_, i) => { const t = fino.slice(Math.max(0, i - j), i + j + 1); return [t.reduce((s, p) => s + p[0], 0) / t.length, t.reduce((s, p) => s + p[1], 0) / t.length] })
  let saida = [fino[0], ...liso.filter((_, i) => i && i % passo === 0), pts.at(-1)]
  if (pausa) { const k = 1 + r.ate(saida.length - 1); saida.splice(k, 0, ...Array(20).fill(saida[k])) }
  return saida.map(([x, y]) => [x + normal() * tremor, y + normal() * tremor])
}

const DEDOS = {
  'calmo': { erro: 6, pressa: 0.7, passo: 4, tremor: 0.3 },
  'rápido': { erro: 8, pressa: 1.6, passo: 10, tremor: 0.3 },
  'lento, que para e treme': { erro: 6, pressa: 0.7, passo: 1, tremor: 1, pausa: true },
  'desajeitado': { erro: 11, pressa: 1.6, passo: 10, tremor: 1 },
}
const M = 1500, CAPS = [18, 20, 22, 24, 26, 28, 30, 34]
console.log(`\nPalavras lidas certas (%), 3 sementes de ${M}. Simples = o melhor de ${CAPS.length} raios, escolhido em cada linha.`)
console.log('dedo | letras | raio da roda (tela) | simples | nossa, menor e maior semente')
for (const [nome, d] of Object.entries(DEDOS)) for (const n of [5, 6, 7]) for (const [raio, tela] of [[86, '320×568'], [112, '360×780']]) {
  const cs = centros(n, raio), area = areas(n, raio), ok = CAPS.map(() => 0), nossa = []
  for (let s = 0; s < 3; s++) {
    const r = sorteio(1000 * s + n + raio)
    let certas = 0
    for (let i = 0; i < M; i++) {
      const alvo = r.embaralha([...Array(n).keys()]).slice(0, 3 + r.ate(n - 2)), pts = dedo(r, cs, alvo, d), a = alvo.join()
      const g = comecar(cs, area, pts[0])
      if (g && soltar(pts.slice(1).reduce(mover, g)).join() === a) certas++
      if (s === 0) CAPS.forEach((c, k) => { if (simples(cs, c, pts).join() === a) ok[k]++ })
    }
    nossa.push((certas / M) * 100)
  }
  console.log(`${nome} | ${n} | ${raio} (${tela}) | ${((Math.max(...ok) / M) * 100).toFixed(1)} | ${(nossa.reduce((a, b) => a + b) / 3).toFixed(1)}, ${Math.min(...nossa).toFixed(1)} a ${Math.max(...nossa).toFixed(1)}`)
}
// Passar reto, parando no meio do caminho entre a 1ª e a 3ª letra: a 2ª não pode entrar.
for (const t of [1, 2, 3]) {
  const r = sorteio(t), cs = centros(7, 86), u = () => ((r.ate(2001) - 1000) / 1000) * t
  let erra = 0
  for (let i = 0; i < 1000; i++) {
    const meio = [(cs[0][0] + cs[2][0]) / 2, (cs[0][1] + cs[2][1]) / 2]
    const pts = [cs[0], ...Array.from({ length: 20 }, () => [meio[0] + u(), meio[1] + u()]), cs[2]]
    if (soltar(pts.slice(1).reduce(mover, comecar(cs, areas(7, 86), pts[0]))).join() !== '0,2') erra++
  }
  console.log(`Parar no meio do caminho com tremor de ±${t} px: letra errada em ${(erra / 10).toFixed(1)}%`)
}
