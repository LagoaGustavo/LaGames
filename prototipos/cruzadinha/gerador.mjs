// Gerador de cruzadinhas a partir de uma roda de letras. Funções puras: o acaso vem de fora (semente).

export const chave = (p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Sorteio só com contas inteiras: mesma semente, mesma fase em qualquer aparelho. */
export function sorteio(semente) {
  let s = semente >>> 0
  const prox = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (t ^ (t >>> 14)) >>> 0
  }
  const ate = (n) => prox() % n
  const embaralha = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = ate(i + 1); [a[i], a[j]] = [a[j], a[i]] }
    return a
  }
  return { ate, embaralha }
}

const conta = (k) => { const c = new Uint8Array(26); for (let i = 0; i < k.length; i++) c[k.charCodeAt(i) - 97]++; return c }
const cabe = (a, b) => { for (let i = 0; i < 26; i++) if (a[i] > b[i]) return false; return true }

const mascara = (c) => { let m = 0; for (let i = 0; i < 26; i++) if (c[i]) m |= 1 << i; return m }

/** Todas as rodas possíveis: um jogo de letras (com repetição) que forma ao menos uma palavra com todas elas. */
export function rodas(grade, tamanhos = [5, 6, 7]) {
  const itens = grade.map((p) => { const k = chave(p), c = conta(k); return { p, k, c, m: mascara(c), n: k.length, em: 0 } })
  const por = new Map()
  for (const it of itens) {
    if (!tamanhos.includes(it.n)) continue
    const letras = [...it.k].sort().join('')
    if (!por.has(letras)) por.set(letras, { letras, c: it.c, m: it.m, n: it.n })
  }
  const saida = []
  for (const r of por.values()) {
    const dela = itens.filter((i) => i.n <= r.n && !(i.m & ~r.m) && cabe(i.c, r.c))
    for (const i of dela) i.em++
    saida.push({ letras: r.letras, dela })
  }
  // `peso`: em quantas rodas a palavra cabe. As que cabem em muitas (ARO, ERA) são sorteadas menos.
  return saida.map(({ letras, dela }) => ({ letras, palavras: dela.map((i) => i.p), peso: dela.map((i) => i.em) }))
}

/** Palavras irmãs não caem na mesma fase: MENINO/MENINA, FALA/FALAR, CANTO/CANTOR. */
export function irmas(a, b) {
  const [x, y] = [chave(a), chave(b)].sort((p, q) => p.length - q.length)
  if (x.length === y.length) return x.slice(0, -1) === y.slice(0, -1) && /[aeo]$/.test(x) && /[aeo]$/.test(y)
  return y === x + 'r' || y === x + 's' || (y.length - x.length === 1 && y.endsWith('r') && y.slice(0, -2) === x.slice(0, -1))
}

export const CAIXA = { colunas: 11, linhas: 9 } // casas de 24 px + 2 de vão, em 320 × 568 (ver LEIAME)
const L = 40, MEIO = 20 // tabuleiro de rascunho, maior que qualquer caixa

/** Uma tentativa de encaixe. `acentos`: só cruza letra com letra igual, acento incluído. */
function encaixar(lista, quantas, caixa, r, acentos) {
  const teto = Math.max(1, Math.floor(quantas / 3)) // no máximo um terço com 3 letras
  let curtas = 0
  const casa = new Array(L * L).fill('')
  const dono = new Uint8Array(L * L) // 1 = usada na horizontal, 2 = na vertical
  const postas = []
  let x0 = MEIO, x1 = MEIO, y0 = MEIO, y1 = MEIO, cruzes = 0
  const por = (p, letras, x, y, v) => {
    for (let i = 0; i < letras.length; i++) {
      const j = v ? (y + i) * L + x : y * L + x + i
      if (casa[j]) cruzes++
      casa[j] = letras[i]; dono[j] |= v ? 2 : 1
    }
    const fx = v ? x : x + letras.length - 1, fy = v ? y + letras.length - 1 : y
    if (!postas.length) { x0 = x; x1 = fx; y0 = y; y1 = fy }
    else { x0 = Math.min(x0, x); x1 = Math.max(x1, fx); y0 = Math.min(y0, y); y1 = Math.max(y1, fy) }
    postas.push({ p, x, y, v })
  }
  const testa = (letras, x, y, v) => {
    const n = letras.length, dx = v ? 0 : 1, dy = v ? 1 : 0
    const fx = x + dx * (n - 1), fy = y + dy * (n - 1)
    const larg = Math.max(x1, fx) - Math.min(x0, x) + 1, alt = Math.max(y1, fy) - Math.min(y0, y) + 1
    if (larg > caixa.colunas || alt > caixa.linhas) return null
    if (casa[(y - dy) * L + x - dx] || casa[(fy + dy) * L + fx + dx]) return null
    let cruza = 0
    for (let i = 0; i < n; i++) {
      const j = (y + dy * i) * L + x + dx * i
      if (casa[j]) {
        if (casa[j] !== letras[i] || dono[j] & (v ? 2 : 1)) return null
        cruza++
      } else if (v ? casa[j - 1] || casa[j + 1] : casa[j - L] || casa[j + L]) return null
    }
    if (!cruza) return null
    return cruza * 60 - (larg * alt - (x1 - x0 + 1) * (y1 - y0 + 1)) - Math.abs(larg - alt)
  }
  for (const p of lista) {
    if (postas.length === quantas) break
    if ((p.length === 3 && curtas === teto) || postas.some((w) => irmas(w.p, p))) continue
    const letras = [...(acentos ? p : chave(p))]
    if (!postas.length) { por(p, letras, MEIO, MEIO, r.ate(2) === 1 && letras.length <= caixa.linhas); continue }
    let melhor = -1e9, onde = null
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const c = casa[y * L + x]
        if (!c || dono[y * L + x] === 3) continue
        const v = dono[y * L + x] === 1
        for (let i = 0; i < letras.length; i++) {
          if (letras[i] !== c) continue
          const px = v ? x : x - i, py = v ? y - i : y
          const nota = testa(letras, px, py, v)
          if (nota !== null) {
            const n = nota * 8 + r.ate(8)
            if (n > melhor) { melhor = n; onde = [px, py, v] }
          }
        }
      }
    if (onde) { por(p, letras, ...onde); if (p.length === 3) curtas++ }
  }
  return {
    colunas: x1 - x0 + 1, linhas: y1 - y0 + 1, cruzes,
    palavras: postas.map(({ p, x, y, v }) => ({ p, x: x - x0, y: y - y0, v })),
  }
}

/** `vistas` (opcional): quantas vezes cada palavra saiu nas últimas partidas; as mais vistas vão para o fim da fila. */
/** Uma fase: a roda, a quantidade pedida e a semente decidem tudo. `null` se não houver jeito. */
export function gerar(roda, quantas, semente, { caixa = CAIXA, tentativas = 60, acentos = true, vistas } = {}) {
  const r = sorteio(semente)
  const n = roda.letras.length
  if (roda.palavras.length < quantas) return null
  const grandes = roda.palavras.filter((p) => p.length === n)
  let melhor = null, nota = -1e9
  for (let t = 0; t < tentativas; t++) {
    const primeira = grandes[r.ate(grandes.length)]
    // Sorteio com peso: palavra que cabe em muitas rodas fica para o fim da fila mais vezes.
    const fila = roda.palavras.map((p, i) => [r.ate(1000) + 2 * Math.min(roda.peso[i], 500) + 1500 * (vistas?.get(p) ?? 0), p]).filter(([, p]) => p !== primeira).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(([, p]) => p)
    const longas = fila.filter((p) => p.length > 3), curtas = fila.filter((p) => p.length === 3)
    const nCurtas = Math.min(curtas.length, Math.max(1, Math.floor(quantas / 3)))
    const escolhidas = [...longas.slice(0, quantas - 1 - nCurtas), ...curtas.slice(0, nCurtas)]
    const reserva = [...longas.slice(quantas - 1 - nCurtas), ...curtas.slice(nCurtas)]
    escolhidas.sort((a, b) => b.length - a.length)
    const f = encaixar([primeira, ...escolhidas, ...reserva], quantas, caixa, r, acentos)
    if (f.palavras.length < quantas) continue
    // Grade compacta dá casa maior na tela; cruzamento dá ajuda e beleza.
    const v = f.cruzes * 12 - f.colunas * f.linhas - 3 * Math.max(0, f.colunas - 8) - 3 * Math.max(0, f.linhas - 8) - 120 * f.palavras.reduce((s, w) => s + (vistas?.get(w.p) ?? 0), 0)
    if (v > nota) { nota = v; melhor = f }
  }
  return melhor && { letras: roda.letras, ...melhor }
}

/** A roda seguinte do jogo livre: entre as primeiras 20 da fila, a que tem as palavras menos vistas. */
export function escolherRoda(fila, quantas, vistas) {
  let melhor = null, nota = Infinity
  for (const roda of fila.slice(0, 20)) {
    const n = roda.palavras.map((p) => vistas.get(p) ?? 0).sort((a, b) => a - b).slice(0, quantas).reduce((a, b) => a + b, 0)
    if (n < nota) { nota = n; melhor = roda }
  }
  return melhor
}

/** Ordem das letras no círculo que não entrega nenhuma palavra lida em volta, nos dois sentidos. */
export function dispor(letras, proibidas, semente) {
  const r = sorteio(semente)
  for (let t = 0; t < 200; t++) {
    const a = r.embaralha([...letras]).join('')
    const volta = a + a, tras = [...volta].reverse().join('')
    if (!proibidas.some((k) => k.length >= 4 && (volta.includes(k) || tras.includes(k)))) return a
  }
  return null
}

/** Quantas sequências diferentes das letras da roda servem num padrão ("_a__o"). */
export function arranjos(letras, padrao) {
  const c = conta(letras)
  for (const l of padrao) if (l !== '_') { if (!c[l.charCodeAt(0) - 97]--) return 0 }
  const vagas = [...padrao].filter((l) => l === '_').length
  const vai = (k) => {
    if (!k) return 1
    let s = 0
    for (let i = 0; i < 26; i++) if (c[i]) { c[i]--; s += vai(k - 1); c[i]++ }
    return s
  }
  return vai(vagas)
}

/**
 * Dificuldade: em cada passo, a palavra que falta com MENOS arranjos possíveis, dadas as casas já abertas.
 * `pior` é o passo mais aberto; `soma` é o trabalho todo (em dobras: 10 = ~1.000 arranjos).
 */
export function dificuldade(fase) {
  const aberta = new Set(), falta = [...fase.palavras]
  const casas = (w) => [...w.p].map((_, i) => `${w.x + (w.v ? 0 : i)},${w.y + (w.v ? i : 0)}`)
  let pior = 0, soma = 0
  while (falta.length) {
    let m = Infinity, qual = 0
    falta.forEach((w, i) => {
      const cs = casas(w), k = chave(w.p)
      const a = arranjos(fase.letras, cs.map((c, j) => (aberta.has(c) ? k[j] : '_')).join(''))
      if (a < m) { m = a; qual = i }
    })
    const [w] = falta.splice(qual, 1)
    casas(w).forEach((c) => aberta.add(c))
    const d = Math.log2(m)
    pior = Math.max(pior, d); soma += d
  }
  return { pior, soma }
}
