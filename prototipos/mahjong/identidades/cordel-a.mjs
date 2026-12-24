// Oito desenhos do cordel, na mesma mão de cordel.mjs. Desenhos originais.
import { P, V, C, forma, traco, bola } from './goivas.mjs'

export const desenhos = [
  { id: 'zabumba', nome: 'Zabumba', svg:
    forma(P, 'M5 30C5 12 59 12 59 30V62C59 80 5 80 5 62Z') +
    forma(C, 'M10 30C10 18 54 18 54 30C54 42 10 42 10 30Z') +
    traco(P, 'M29 30L51 7', 5) + forma(P, 'M20 30C20 23 37 23 37 30C37 37 20 37 20 30Z') +
    forma(V, 'M4.800 63Q32 74.500 59.200 63C58 80.500 6 80.500 4.800 63Z') +
    traco(C, 'M5 62.500Q32 75 59 62.500', 3) +
    traco(C, 'M9 43L17 57L25 47L32 60L39 47L47 57L55 43', 3.2) },
  { id: 'sombrinha', nome: 'Sombrinha', svg:
    `<g transform="translate(-0.500 3) rotate(-20 32 40) scale(.94)">` +
    traco(P, 'M34 40V74', 5) + bola(V, 34, 75, 5.6) +
    forma(P, 'M31 3H37V9C56 11 66 27 65 48Q59 41 53.500 47Q47 41 41 47Q34 41 27 47Q21 41 14.500 47Q9 41 3 48C2 27 12 11 31 9Z') +
    forma(V, 'M34 11C28 20 27 32 27 47Q21 41 14.500 47C14 30 21 17 34 11ZM34 11C40 20 41 32 41 47Q47 41 53.500 47C54 30 47 17 34 11Z') +
    traco(C, 'M34 12C21 18 14 30 14.500 47M34 12C28 21 26.500 32 27 47M34 12C40 21 41.500 32 41 47M34 12C47 18 54 30 53.500 47', 3.2) + '</g>' },
  { id: 'ferradura', nome: 'Ferradura', svg:
    forma(P, 'M6 4H23V13H19C14 34 18 56 32 56C46 56 50 34 45 13H41V4H58V13C68 47 54 76 32 76C10 76 -4 47 6 13Z') +
    [[11, 23], [10.500, 39], [16, 54], [48, 54], [53.500, 39], [53, 23]].map(([x, y]) => bola(C, x, y, 3)).join('') },
  { id: 'moringa', nome: 'Moringa', svg:
    traco(P, 'M30 29C9 18 0 34 13 46', 5) +
    forma(V, 'M28 3H42Q45 7 45.500 13H24.500Q25 7 28 3Z') +
    forma(P, 'M20 16H50V22H42L41 31C53 34 59 43 59 53C59 65 52 71 45 76H21C13 71 7 65 7 53C7 43 15 34 29 31L28 22H20Z') +
    traco(C, 'M11 48L18.500 55L26 48L33.500 55L41 48L48.500 55L55 49', 3.2) + traco(C, 'M15 64H51', 3) },
  { id: 'tartaruga', nome: 'Tartaruga', svg:
    `<g transform="translate(1.600 1.500) scale(.95)">` +
    forma(P, 'M32 3C40 3 42 11 38 19H26C22 11 24 3 32 3ZM22 23C15 17 4 20 4 42C10 41 14 37 17 34ZM42 23C49 17 60 20 60 42C54 41 50 37 47 34ZM17 57C9 60 7 67 9 74C16 75 22 72 25 66ZM47 57C55 60 57 67 55 74C48 75 42 72 39 66ZM25 71H39L32 80Z') +
    traco(C, 'M32 18C46 18 51 31 51 44C51 59 43 71 32 71C21 71 13 59 13 44C13 31 18 18 32 18Z', 5) +
    forma(P, 'M32 18C46 18 51 31 51 44C51 59 43 71 32 71C21 71 13 59 13 44C13 31 18 18 32 18Z') +
    forma(V, 'M32 33L41 39V50L32 56L23 50V39Z') +
    traco(C, 'M32 33L41 39V50L32 56L23 50V39ZM32 33V23M41 39L47 35M41 50L47 54M32 56V66M23 50L17 54M23 39L17 35', 3) + '</g>' },
  { id: 'piao', nome: 'Pião', svg:
    `<g transform="rotate(14 32 40)">` +
    forma(P, 'M25 2H39V13C52 15 60 24 60 34C60 47 46 54 36.500 65L32 78L27.500 65C18 54 4 47 4 34C4 24 12 15 25 13Z') +
    forma(V, 'M3.800 30H60.200Q61 36 57.700 43H6.300Q3 36 3.800 30Z') +
    traco(C, 'M4 28.500H60M6 43.500H58M20 54H44', 3) + '</g>' + traco(P, 'M5 74Q10 67 17 71M34 76Q46 78 52 68', 3.4) },
  { id: 'casa', nome: 'Casa', svg:
    forma(P, 'M14 6H50L62 34H2Z') + traco(C, 'M22 13L17 27M32 13V27M42 13L47 27', 3) +
    forma(P, 'M7 38H57V74H7Z') + forma(C, 'M13 44H26V55H13ZM33 45H50V74H33Z') +
    forma(V, 'M36.500 48.500H46.500V74H36.500Z') + traco(C, 'M13 61H20M19 67H27', 3) + traco(P, 'M4 74H60', 4) },
  { id: 'milho', nome: 'Milho', svg:
    `<g transform="translate(1.300 1.300) scale(.95) rotate(22 32 40)">` +
    forma(P, 'M32 -2C46 5 50 22 49 40C48 56 42 66 32 68C22 66 16 56 15 40C14 22 18 5 32 -2Z') +
    traco(C, 'M26.500 9V60M37.500 9V60M20 18H44M17 28H47M17 38H47M17 48H47', 3) +
    ['', ' transform="matrix(-1 0 0 1 64 0)"'].map((t) => `<g${t}>` +
      forma(C, 'M34 76C6 74 -4 50 5 26C20 34 34 52 34 76Z') + forma(V, 'M30 73C9 71 0 52 7 31C19 39 29 54 30 73Z') + '</g>').join('') +
    traco(P, 'M32 71V80', 6) + '</g>' },
]
