// Os traços do cordel, para todos os desenhos terem a mesma mão.
// Três "goivas": preto (tinta1), segundo tom (tinta2) e corte (a cor da face).
export const P = 'var(--tinta1)', V = 'var(--tinta2)', C = 'var(--face)'
export const n = (v) => +v.toFixed(1)
export const forma = (cor, d) => `<path fill="${cor}" d="${d}"/>`
export const traco = (cor, d, w = 3) =>
  `<path fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
export const bola = (cor, x, y, r) => `<circle fill="${cor}" cx="${x}" cy="${y}" r="${r}"/>`
export const giro = (x, y, rx, ry, graus) => {
  const a = (graus - 90) * Math.PI / 180
  return `${n(x + rx * Math.cos(a))} ${n(y + ry * Math.sin(a))}`
}
export const estrela = (x, y, fora, dentro, pontas = 5) =>
  'M' + Array.from({ length: pontas * 2 }, (_, i) =>
    giro(x, y, i % 2 ? dentro : fora, i % 2 ? dentro : fora, i * 180 / pontas)).join('L') + 'Z'
