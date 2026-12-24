// O arrasto na roda, sem tela. Posições em px a partir do centro da roda.

/** Centros das letras: a primeira no alto, no sentido do relógio. */
export const centros = (n, raio) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return [Math.cos(a) * raio, Math.sin(a) * raio]
  })

/**
 * As duas áreas de cada letra. Quem vai de uma letra à segunda seguinte passa a `passagem` px da letra do
 * meio: o miolo fica menor que isso. Com 5 letras, ou em roda grande, sobra espaço e o miolo vira a área toda.
 */
export function areas(n, raio) {
  const passagem = raio * (1 - Math.cos((2 * Math.PI) / n))
  const anel = Math.min(36, raio * Math.sin(Math.PI / n) * 0.96)
  return { anel, miolo: Math.max(16, Math.min(anel, passagem - 13)) }
}

const VIRADA = (38 * Math.PI) / 180
const ANTES = 22, DEPOIS = 9 // px: de onde o dedo vinha e para onde vai
const GRAO = 3 // o rastro só guarda pontos a esta distância: dedo parado ou tremendo não o enche de ruído
const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Letra nova entra; a penúltima desfaz a última; letra já usada no meio do traço é ignorada. */
const entra = (traco, i) =>
  traco.length > 1 && traco[traco.length - 2] === i ? traco.slice(0, -1) : traco.includes(i) ? traco : [...traco, i]

export function comecar(cs, area, ponto) {
  const i = cs.findIndex((c) => longe(c, ponto) <= area.anel)
  return i < 0 ? null : { cs, area, traco: [i], rastro: [ponto], perto: null, dentro: i, ultimo: ponto }
}

/**
 * O dedo andou. No miolo a letra entra na hora. No anel em volta, só se o dedo VIRAR ali: quem passa reto está a
 * caminho de outra. Confere o trecho inteiro desde o último aviso: dedo rápido não pula letra.
 */
export function mover(g, ponto) {
  const [ax, ay] = g.ultimo, n = Math.max(1, Math.ceil(longe(ponto, g.ultimo) / 3))
  let { traco, rastro, perto, dentro } = g
  for (let k = 1; k <= n; k++) {
    const p = [ax + ((ponto[0] - ax) * k) / n, ay + ((ponto[1] - ay) * k) / n]
    if (longe(p, rastro[rastro.length - 1]) >= GRAO) rastro = [...rastro.slice(-19), p]
    let i = -1, dist = Infinity
    g.cs.forEach((c, j) => { const d = longe(c, p); if (d < dist) { dist = d; i = j } })
    if (dist > g.area.anel) i = -1
    if (dentro >= 0 && i !== dentro) dentro = -1
    if (perto && perto.i !== i) perto = null
    if (i < 0 || i === dentro) continue
    if (dist <= g.area.miolo) { traco = entra(traco, i); dentro = i; perto = null; continue }
    if (!perto || dist < perto.dist) {
      let q = rastro.length - 1
      while (q > 0 && longe(rastro[q], p) < ANTES) q--
      perto = { i, dist, p, de: rastro[q] }
    } else if (longe(p, perto.p) >= DEPOIS && longe(perto.p, perto.de) >= ANTES / 2) {
      const a = Math.atan2(perto.p[1] - perto.de[1], perto.p[0] - perto.de[0])
      const b = Math.atan2(p[1] - perto.p[1], p[0] - perto.p[0])
      const v = Math.abs(((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
      if (v > VIRADA) { traco = entra(traco, i); dentro = i; perto = null }
    }
  }
  return { ...g, traco, rastro, perto, dentro, ultimo: ponto }
}

/** A letra em que o dedo está encostando de lado. A tela a mostra acesa de leve ANTES de soltar. */
export const candidata = (g) => (g.perto && !g.traco.includes(g.perto.i) ? g.perto.i : -1)

/** Soltou: entra a candidata, que já estava à vista. Soltar nunca desfaz uma letra. */
export const soltar = (g) => (candidata(g) < 0 ? g.traco : [...g.traco, candidata(g)])
