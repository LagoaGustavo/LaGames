// Mais 8 desenhos do cordel, com as mesmas goivas de cordel.mjs. Desenhos originais.
// Cada svg é o miolo para viewBox="0 0 64 80".
import { P, V, C, n, forma, traco, bola, giro } from './goivas.mjs'

const espelho = (s) => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`
const oval = (cor, x, y, rx, ry) => `<ellipse fill="${cor}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`

// Aba do chapéu: os cortes curtos são a palha trançada.
const palha = [-66, -44, -22, 0, 22, 44, 66].map((g) =>
  `M${giro(32, 52, 21, 12.5, 180 + g)}L${giro(32, 52, 24.5, 17, 180 + g)}`).join('')

// Abacaxi: a casca é uma oval cortada em losangos; o corte para antes da beirada.
const casca = [-1, 1].flatMap((k) => [-1, 1].map((s) => {
  const [x, y, rx, ry, lx, ly] = [32, 53, 18, 20, 7.5, 8.5], d = k * lx
  const a = (lx / rx) ** 2 + (ly / ry) ** 2, b = 2 * d * lx / rx ** 2, r = Math.sqrt(b * b - 4 * a * ((d / rx) ** 2 - 1))
  const p = (t) => `${n(x + d + lx * t)} ${n(y + s * ly * t)}`
  return `M${p((-b - r) / (2 * a))}L${p((-b + r) / (2 * a))}`
})).join('')

const raiosRoda = Array.from({ length: 8 }, (_, i) => `M32 34L${giro(32, 34, 23, 23, i * 45)}`).join('')

// Concha: leque de 5 gomos com a beirada ondulada.
const gomo = (g) => giro(32, 50, 27.5, 40, g)
const leque = 'M26 64L' + gomo(-90) + [-72, -36, 0, 36, 72].map((g) =>
  `Q${giro(32, 50, 34, 57, g)} ${gomo(g + 18)}`).join('') + 'L38 64Q32 69 26 64Z'

// Beija-flor: o corte em volta separa a asa do corpo mesmo numa cor só.
const corpo = 'M4 10L18 19C24 14 33 17 35 25C37 33 43 40 43 49C43 57 47 64 56 71L44 69L41 77C36 66 20 60 17 47C15 39 14 33 13 25Z'
const asa = 'M27 43C28 26 42 10 59 5C60 13 58 18 54 23C56 28 53 33 48 35C47 42 39 46 27 43Z'

export const desenhos = [
  { id: 'chapeu', nome: 'Chapéu', svg:
    oval(P, 32, 52, 28, 20) + traco(C, palha, 3) +
    forma(C, 'M12 49L17 16H47L52 49Q32 65 12 49Z') +
    forma(P, 'M16 46L19 21C20 9 28 8 32 13C36 8 44 9 45 21L48 46Q32 59 16 46Z') +
    forma(V, 'M17.6 33Q32 42 46.4 33L47.6 43Q32 53.5 16.4 43Z') },
  { id: 'triangulo', nome: 'Triângulo', svg:
    traco(P, 'M45 71.5H9L32 20L55.5 63', 8) + traco(P, 'M32 17C24 13 26 5 32 5S40 13 32 17', 3.4) +
    traco(V, 'M23 60L33.5 43', 5.5) },
  { id: 'caranguejo', nome: 'Caranguejo', svg:
    espelho(traco(V, 'M15 48L6 52L5 61M17 55L9 63L10 72M23 60L19 68L22 76', 4) +
      traco(P, 'M15 41L9 34L11 24', 5) + traco(P, 'M26 38V28', 4) + bola(P, 26, 25, 5) + bola(C, 26, 25, 2) +
      forma(P, 'M12 27C1 26 0 10 11 4C10 9 11 12 13 15C15 11 19 9 24 10C25 20 20 27 12 27Z')) +
    forma(P, 'M11 46C11 37 21 34 32 34C43 34 53 37 53 46C53 58 43 66 32 66C21 66 11 58 11 46Z') +
    traco(C, 'M20 45Q32 51 44 45M25 55Q32 59 39 55', 3.2) },
  { id: 'abacaxi', nome: 'Abacaxi', svg:
    oval(P, 32, 53, 22, 24) +
    forma(V, 'M32 44.5L39.5 53L32 61.5L24.5 53Z') + traco(C, casca, 3.2) +
    espelho(forma(P, 'M30 31C19 30 10 24 6 13C17 14 27 20 31 30ZM31 31C22 24 16 14 18 4C27 9 32 19 32 31Z')) +
    forma(V, 'M32 31C26 23 27 12 32 4C37 12 38 23 32 31Z') },
  { id: 'carta', nome: 'Carta', svg:
    forma(P, 'M9 13H55Q57 13 56 15L32 42L8 15Q7 13 9 13Z') +
    forma(P, 'M5 19L32 48L59 19V64Q59 67 56 67H8Q5 67 5 64Z') + traco(C, 'M12 60L22 49M52 60L42 49', 3.4) +
    bola(C, 32, 42, 10.5) + bola(V, 32, 42, 7.4) },
  { id: 'roda', nome: 'Roda', svg:
    `<circle fill="none" stroke="${P}" stroke-width="7.5" cx="32" cy="34" r="24"/>` + traco(P, raiosRoda, 4.6) +
    bola(P, 32, 34, 9.5) + bola(V, 32, 34, 5) + traco(V, 'M7 72H57', 5) },
  { id: 'concha', nome: 'Concha', svg:
    forma(P, leque) + forma(V, 'M15 63.5L25 69.5Q32 73 39 69.5L49 63.5L46 76Q32 79 18 76Z') +
    traco(C, [-54, -18, 18, 54].map((g) => `M${giro(32, 62, 6, 9, g)}L${giro(32, 50, 26, 38, g)}`).join(''), 3.2) },
  { id: 'beijaflor', nome: 'Beija-flor', svg:
    forma(V, 'M42 44C49 45 56 43 61 38C61 50 54 59 43 58Z') +
    traco(C, corpo, 6) + forma(P, corpo) + traco(C, asa, 6) + forma(P, asa) +
    traco(C, 'M36 35Q40 25 48 18', 3) + bola(C, 23, 25, 2.6) },
]
