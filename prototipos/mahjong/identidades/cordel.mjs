// Identidade "cordel": blocos de madeira entalhados, gravura de uma cor e meia.
// Desenhos originais. Cada svg é o miolo para viewBox="0 0 64 80".
import { P, V, C, forma, traco, bola, giro } from './goivas.mjs'

export const id = 'cordel'
export const nome = 'Cordel'

export const temas = {
  claro: {
    fundo: '#E9DBBD', mesa: '#D9C49C', texto: '#241A14',
    face: '#FBF3E0', borda: '#4A3526', lado: '#A67C52', sombra: '#6B4E35',
    tinta1: '#211814', tinta2: '#B5391F', tinta3: '#8A5A14', tinta4: '#2F6650',
  },
  escuro: {
    fundo: '#15100D', mesa: '#211913', texto: '#F5E8CC',
    face: '#3D2C21', borda: '#8C6A4A', lado: '#6E4F37', sombra: '#090605',
    tinta1: '#F7EACF', tinta2: '#F2895C', tinta3: '#E5B25A', tinta4: '#8CC3A5',
  },
}

const raios = Array.from({ length: 12 }, (_, i) => {
  const g = i * 30, longo = i % 2 === 0
  return forma(longo ? P : V,
    `M${giro(32, 40, 20, 20, g - 14)}L${giro(32, 40, longo ? 29 : 28, longo ? 35 : 32, g)}L${giro(32, 40, 20, 20, g + 14)}Z`)
}).join('')

const petalas = Array.from({ length: 6 }, (_, i) =>
  `<path fill="${P}" transform="rotate(${i * 60} 32 27)" d="M32 23C24 18 24 5 32 5C40 5 40 18 32 23Z"/>`).join('')

export const desenhos = [
  { id: 'sol', nome: 'Sol', svg:
    raios + bola(P, 32, 40, 17) + bola(C, 26, 37, 2.8) + bola(C, 38, 37, 2.8) + traco(C, 'M25 44.5Q32 51.5 39 44.5', 3.2) },
  { id: 'lua', nome: 'Lua', svg:
    forma(P, 'M44 7C20 3 6 20 6 40C6 60 20 77 44 73C35 69 29 62 27 54L25 48L32 43C27 39 26 34 27 28C29 18 35 11 44 7Z') +
    traco(C, 'M13 33Q17 38 21 33', 3.4) + traco(C, 'M19 54L28 53', 3.4) +
    bola(V, 17, 45, 3.4) },
  { id: 'mandacaru', nome: 'Mandacaru', svg:
    forma(P, 'M25 70V20C25 11 39 11 39 20V44H45V31C45 24 56 24 56 31V46C56 51 53 54 48 54H39V70Z') +
    forma(P, 'M27 60H16C11 60 8 57 8 52V38C8 31 19 31 19 38V50H27Z') +
    traco(C, 'M32 23V34M32 42V50M32 58V64') +
    forma(V, 'M32 13L24 5L30 7L32 4L34 7L40 5Z') +
    traco(P, 'M10 73H54', 4) },
  { id: 'peixe', nome: 'Peixe', svg:
    forma(V, 'M20 27Q26 12 42 14L37 29ZM22 51Q27 64 38 63L36 50Z') +
    forma(P, 'M5 41C11 22 33 19 45 35L59 22Q54 40 59 58L45 46C33 61 11 59 5 41Z') +
    bola(C, 15, 37, 2.8) + traco(C, 'M22 30Q28 40 22 51M31 32Q36 40 31 49') },
  { id: 'galo', nome: 'Galo', svg:
    forma(V, 'M12 17L10 7L17 11L21 5L24 12L30 10L27 20ZM13 19L5 24L13 27ZM13 27C10 34 18 37 18 29Z') +
    forma(P, 'M12 20C13 11 28 12 28 22C28 32 33 37 39 34C37 22 45 10 59 12C54 16 54 20 59 24C54 27 54 31 58 36C60 52 48 63 33 63C18 63 10 52 13 38C14 32 12 27 12 20Z') +
    bola(C, 19, 21, 2.4) + forma(C, 'M20 40C30 38 40 42 50 38C50 52 40 58 31 57C24 56 20 49 20 40Z') + forma(V, 'M24 43C32 42 39 45 46 43C44 51 38 54 32 53.5C27 53 24 49 24 43Z') +
    traco(P, 'M27 62V73H21M38 62V73H32', 3.6) },
  { id: 'pipa', nome: 'Pipa', svg:
    `<g transform="rotate(18 32 32)">` + forma(P, 'M32 3L54 27L32 57L10 27Z') + forma(V, 'M32 9V27H15.5ZM32 27H48.5L32 49.500Z') +
    traco(C, 'M32 7V52M14 27H50', 3) + '</g>' +
    traco(P, 'M23 57Q14 64 24 68T44 72', 3.4) + forma(V, 'M39 66L50 63L47 70L53 77L41 75Z') },
  { id: 'viola', nome: 'Viola', svg:
    forma(P, 'M25 5H39L37 18V32C46 31 49 39 45 45C54 52 53 75 32 75C11 75 10 52 19 45C15 39 18 31 27 32V18Z') +
    traco(P, 'M21 8.5H43M22 15H42', 3.2) +
    bola(C, 32, 47, 5.5) + traco(V, 'M23 63H41', 4.5) + traco(C, 'M32 22V36') },
  { id: 'chave', nome: 'Chave', svg:
    forma(P, 'M32 5C44 5 50 13 48 21C47 28 41 32 36 33V75H28V33C23 32 17 28 16 21C14 13 20 5 32 5Z') +
    forma(C, 'M32 27C23 21 23 13 28 13Q31 13 32 16Q33 13 36 13C41 13 41 21 32 27Z') +
    forma(P, 'M35 52H50V59H44V63H52V71H35Z') + traco(V, 'M23 40H41', 4.5) },
  { id: 'bandeirinhas', nome: 'Bandeirinhas', svg:
    traco(P, 'M5 12Q32 22 59 12', 3.6) + forma(P, 'M8 16L25 19V45L16.500 37L8 45Z') + forma(V, 'M39 19L56 16V45L47.500 37L39 45Z') +
    traco(P, 'M5 46Q32 56 59 46', 3.6) + forma(P, 'M22 52H42V77L32 67L22 77Z') + bola(C, 32, 59, 3) },
  { id: 'borboleta', nome: 'Borboleta', svg:
    ['', ' transform="matrix(-1 0 0 1 64 0)"'].map((t) => `<g${t}>` +
      forma(P, 'M29 42C28 24 14 12 5 17C4 32 10 45 29 42ZM29 45C14 44 7 54 13 65C22 71 30 60 29 45Z') +
      bola(C, 14, 27, 4) + bola(C, 18.5, 56, 3) + traco(P, 'M31 27Q28 15 21 11') + '</g>').join('') +
    `<rect fill="${V}" x="29.5" y="25" width="5" height="40" rx="2.5"/>` },
  { id: 'tatu', nome: 'Tatu', svg:
    traco(P, 'M11 54Q5 56 5 68', 4) +
    forma(P, 'M12 52H23V69H12ZM32 52H43V69H32Z') +
    forma(P, 'M42 38C38 28 40 22 43 21C47 22 48 28 48 34C50 28 53 26 56 27C57 31 55 35 53 39C57 45 59 52 59 59C59 63 55 63 53 60C50 56 46 57 41 57Z') +
    forma(P, 'M7 59C5 36 13 20 25 20C37 20 45 36 43 59Z') +
    traco(C, 'M38 29Q43.5 38 44 52', 3) +
    traco(V, 'M15 34Q12 43 12.5 52M24 28V52M33 34Q36 43 35.5 52', 4.4) + bola(C, 51, 46, 2.5) },
  { id: 'jangada', nome: 'Jangada', svg:
    forma(P, 'M28 5C46 16 56 32 57 53H28Z') + traco(C, 'M31 39.5H50M31 26H42') +
    traco(P, 'M23 7V58', 4) + forma(P, 'M6 57H58L52 66H13Z') +
    traco(V, 'M7 72Q13 67.5 19 72T32 72T45 72T57 72', 4) },
  { id: 'coracao', nome: 'Coração', svg:
    forma(P, 'M32 73C10 56 5 42 5 28C5 8 26 6 32 20C38 6 59 8 59 28C59 42 54 56 32 73Z') +
    forma(C, 'M32 63C16 50 12 39 12 29C12 16 27 16 32 31C37 16 52 16 52 29C52 39 48 50 32 63Z') +
    forma(V, 'M32 57C20 47 16 38 16 30C16 21 27 23 32 38C37 23 48 21 48 30C48 38 44 47 32 57Z') },
  { id: 'flor', nome: 'Flor', svg:
    traco(P, 'M32 45V74', 4) + petalas + bola(C, 32, 27, 8) + bola(V, 32, 27, 5.5) +
    forma(V, 'M30 71C12 72 8 62 7 54C20 54 28 60 30 71ZM34 71C52 72 56 62 57 54C44 54 36 60 34 71Z') },
  { id: 'folha', nome: 'Folha', svg:
    forma(P, 'M50 5C62 34 54 62 24 64L15 75L10 71L18 61C4 40 20 14 50 5Z') +
    traco(C, 'M21 58L45 19M29 45L27 30M29 45L44 43M37 32L36 21M37 32L48 30M23.5 54L38 54') },
  { id: 'boi', nome: 'Boi', svg:
    forma(P, 'M18 27C6 27 1 14 7 4C10 14 17 17 25 17H39C47 17 54 14 57 4C63 14 58 27 46 27Z') +
    forma(V, 'M16 30L3 32Q5 43 17 42ZM48 30L61 32Q59 43 47 42Z') +
    forma(P, 'M17 24H47L49 40L43 55H21L15 40Z') + forma(C, 'M32 24L38 34L32 44L26 34Z') +
    bola(C, 23, 38, 2.8) + bola(C, 41, 38, 2.8) +
    forma(P, 'M19 57H45C52 62 50 76 32 76C14 76 12 62 19 57Z') + bola(C, 25, 66, 3) + bola(C, 39, 66, 3) },
  { id: 'cobra', nome: 'Cobra', svg:
    traco(P, 'M22 17H42C56 17 56 36 42 36H22C8 36 8 55 22 55H38Q50 55 52 70', 10) +
    forma(P, 'M38 12C31 12 28 7 20 7C12 7 7 12 7 17C7 22 12 27 20 27C28 27 31 22 38 22Z') + bola(C, 20, 15, 2.5) +
    traco(V, 'M8 24L5 31M8 24L12 31', 3) +
    traco(C, 'M35 15V19M43.5 15V19M42 34V38M33 34V38M24 34V38M24 53V57M33 53V57') },
  { id: 'sanfona', nome: 'Sanfona', svg:
    forma(P, 'M5 18L17 14V66L5 62ZM59 18L47 14V66L59 62Z') +
    forma(V, 'M20 20L25 25V55L20 60ZM44 20L39 25V55L44 60Z') + forma(P, 'M28 25L32 20L36 25V55L32 60L28 55Z') +
    [28, 40, 52].map((y) => bola(C, 11, y, 2.6)).join('') + traco(C, 'M53 26V54') },
  { id: 'coruja', nome: 'Coruja', svg:
    forma(P, 'M10 6L23 13H41L54 6C58 24 57 66 32 67C7 66 6 24 10 6Z') +
    bola(C, 21, 27, 8.5) + bola(C, 43, 27, 8.5) + bola(P, 21, 27, 4) + bola(P, 43, 27, 4) +
    forma(V, 'M27 32H37L32 43Z') + traco(C, 'M20 47L24 51L28 47M36 47L40 51L44 47M28 56L32 60L36 56') +
    traco(V, 'M7 72H57', 5) },
  { id: 'caju', nome: 'Caju', svg:
    traco(P, 'M32 17V8', 4) + forma(P, 'M34 14C38 4 50 4 57 9C53 19 42 20 34 14Z') +
    forma(V, 'M32 16C42 16 45 24 47 34C50 46 44 55 32 55C20 55 14 46 17 34C19 24 22 16 32 16Z') +
    traco(C, 'M24 30Q21 37 23 44') +
    forma(P, 'M20 58C28 60 36 60 42 56C50 58 50 68 42 73C32 78 16 72 16 62C16 59 18 57 20 58Z') },
]

export const nomes36 = [
  ...desenhos.map((d) => d.nome),
  'Casa de taipa', 'Chapéu de palha', 'Sombrinha de frevo', 'Fogueira', 'Boi', 'Tartaruga', 'Abacaxi', 'Moringa',
  'Triângulo', 'Ferradura', 'Beija-flor', 'Caranguejo', 'Bota', 'Sino', 'Pião', 'Olho',
]
