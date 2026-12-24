// Identidade "feira": a feira livre brasileira em formas chapadas sobre peça clara.
// Desenhos originais. Cada svg é o miolo para viewBox="0 0 64 80"; cores só por var().
export const id = 'feira';
export const nome = 'Feira';

export const temas = {
  claro: {
    fundo: '#F3E7CF', mesa: '#2F7D66', texto: '#33241C',
    face: '#FFFAEE', borda: '#D9C6A0', lado: '#D3A45F', sombra: '#1C4A3D',
    tinta1: '#D0342C', tinta2: '#2C7F41', tinta3: '#CC7A00', tinta4: '#48244F',
  },
  escuro: {
    fundo: '#17211D', mesa: '#1F4539', texto: '#F4E9D3',
    face: '#EFE4CD', borda: '#BFA97E', lado: '#A57A3E', sombra: '#0B1512',
    tinta1: '#BE2B25', tinta2: '#226E36', tinta3: '#B46600', tinta4: '#3D1D44',
  },
};

const t1 = 'fill="var(--tinta1)"', t2 = 'fill="var(--tinta2)"', t3 = 'fill="var(--tinta3)"', t4 = 'fill="var(--tinta4)"', fc = 'fill="var(--face)"';
// traço arredondado: cor (tinta1..4 ou face) e grossura
const tr = (cor, g, ponta = 'round') => `fill="none" stroke="var(--${cor})" stroke-width="${g}" stroke-linecap="${ponta}" stroke-linejoin="round"`;

export const desenhos = [
  { id: 'caju', nome: 'Caju', svg:
    `<path ${t2} d="M31 14C34 5 45 3 55 7C51 16 41 20 31 14Z"/>
     <path ${t1} d="M31 11C20 11 16 19 14 27C12 34 8 39 11 46C15 56 49 56 53 46C56 39 50 34 48 27C46 19 42 11 31 11Z"/>
     <path ${tr('face', 4)} d="M23 24C21 29 20 33 19 38"/>
     <path ${t4} d="M25 51C33 53 38 57 44 55C52 53 56 61 50 68C43 76 27 77 21 67C16 59 18 50 25 51Z"/>` },
  { id: 'banana', nome: 'Banana', svg:
    `<path ${t3} d="M37 13C36 28 26 37 11 39C4 40 4 49 11 50C31 51 45 36 46 13Z"/>
     <path ${t3} d="M49 13C50 38 38 56 17 61C10 63 11 73 18 74C44 75 62 48 57 13Z"/>
     <path ${tr('tinta4', 8)} d="M41 10L54 10"/>` },
  { id: 'abacaxi', nome: 'Abacaxi', svg:
    `<path ${t2} d="M32 5L38 14L49 9L46 19L56 21L44 32L20 32L8 21L18 19L15 9L26 14Z"/>
     <rect ${t3} x="13" y="30" width="38" height="45" rx="17"/>
     <path ${tr('face', 3)} d="M15 48L32 31M14 64L48 36M25 74L51 50M49 48L32 31M50 64L16 36M39 74L13 50"/>` },
  { id: 'melancia', nome: 'Melancia', svg:
    `<path ${t2} d="M5.3 65.5A65 65 0 0 0 58.7 65.5L54.8 56.5A55 55 0 0 1 9.2 56.5Z"/>
     <path ${t1} d="M32 5L53.5 53.5A52 52 0 0 1 10.5 53.5Z"/>
     <path ${tr('tinta4', 5)} d="M32 25L32 29M25 42L24 46M39 42L40 46"/>` },
  { id: 'manga', nome: 'Manga', svg:
    `<path ${t3} d="M40 19C22 17 6 34 7 53C8 70 24 77 38 71C54 64 60 47 57 33C55 23 48 19 40 19Z"/>
     <path ${t1} d="M40 19C48 19 55 23 57 33C60 47 54 64 38 71C48 56 48 36 32 20Z"/>
     <path ${tr('tinta4', 5)} d="M41 20L41 12"/>
     <path ${t2} d="M39 15C32 4 18 4 9 12C18 21 31 22 39 15Z"/>` },
  { id: 'uva', nome: 'Uva', svg:
    `<path ${tr('tinta4', 5)} d="M32 24L32 9"/>
     <path ${t2} d="M33 17C36 6 47 4 57 8C55 19 44 24 33 17Z"/>
     <g ${t4}><circle cx="14" cy="33" r="9"/><circle cx="32" cy="33" r="9"/><circle cx="50" cy="33" r="9"/>
     <circle cx="23" cy="49.5" r="9"/><circle cx="41" cy="49.5" r="9"/><circle cx="32" cy="66" r="9"/></g>` },
  { id: 'milho', nome: 'Milho', svg:
    `<path ${t3} d="M17 54L17 24C17 12 23 5 32 5C41 5 47 12 47 24L47 54L32 66Z"/>
     <path ${tr('face', 3, 'butt')} d="M27 5L27 62M37 5L37 62M15 17L49 17M15 28L49 28M15 39L49 39M15 50L49 50"/>
     <path ${t2} d="M6 30C4 54 11 71 30.5 75L30.5 65C27 52 16 46 6 30Z"/>
     <path ${t2} d="M58 30C60 54 53 71 33.5 75L33.5 65C37 52 48 46 58 30Z"/>` },
  { id: 'pimenta', nome: 'Pimenta', svg:
    `<path ${t1} d="M10 26C8 52 26 76 56 74C60 73 60 69 56 68C44 64 40 48 40 26Z"/>
     <path ${tr('face', 4)} d="M19 36C20 45 23 51 28 57"/>
     <path ${t2} d="M7 29C7 18 15 15 25 15C35 15 43 18 43 29C37 25 33 31 25 31C17 31 13 25 7 29Z"/>
     <path ${tr('tinta2', 6)} d="M25 17C25 12 28 9 33 8"/>` },
  { id: 'coco', nome: 'Coco verde', svg:
    `<path ${t2} d="M14 28L50 28C62 40 61 62 46 75L18 75C3 62 2 40 14 28Z"/>
     <ellipse ${fc} cx="32" cy="32" rx="16" ry="7"/>
     <path ${tr('tinta1', 6)} d="M30 34L38 9L49 9"/>
     <path ${tr('face', 4)} d="M13 48C12 55 14 60 18 65"/>` },
  { id: 'cenoura', nome: 'Cenoura', svg:
    `<g ${tr('tinta2', 7)}><path d="M32 28L32 9M29 28C25 22 21 18 15 16M35 28C39 22 43 18 49 16"/></g>
     <path ${t3} d="M14 36C14 24 50 24 50 36C49 50 42 65 35 74C33 76 31 76 29 74C22 65 15 50 14 36Z"/>
     <path ${tr('face', 3.5)} d="M14 40L27 40M49 48L37 48M21 57L30 57"/>` },
  { id: 'berinjela', nome: 'Berinjela', svg:
    `<path ${t4} d="M34 20C30 33 7 36 7 56C7 68 17 75 29 75C48 75 58 56 56 32C55 22 42 16 34 20Z"/>
     <path ${tr('face', 4)} d="M17 56C18 50 22 47 27 44"/>
     <path ${t2} d="M27 27C28 16 35 12 45 13C55 14 60 21 59 34C54 30 51 29 48 34C44 28 40 26 36 30C34 26 31 25 27 27Z"/>
     <path ${tr('tinta2', 7)} d="M46 16L49 8"/>` },
  { id: 'alho', nome: 'Alho', svg:
    `<path ${tr('tinta4', 4)} d="M28 7L36 7C36 21 40 26 48 33C62 46 58 67 43 67C40 71 24 71 21 67C6 67 2 46 16 33C24 26 28 21 28 7Z"/>
     <path ${tr('tinta4', 4)} d="M31 28C20 40 17 54 21 66M33 28C44 40 47 54 43 66"/>
     <path ${tr('tinta4', 4)} d="M27 73L37 73"/>` },
  { id: 'pastel', nome: 'Pastel', svg:
    `<g transform="translate(33 40) rotate(14) scale(.92) translate(-31.5 -40)"><g ${t3}><path d="M14 8A40 32 0 0 1 14 72A5 5 0 0 1 9 67L9 13A5 5 0 0 1 14 8Z"/>
     <circle cx="17.9" cy="11.2" r="5.5"/><circle cx="31.4" cy="14.4" r="5.5"/><circle cx="41.5" cy="20.6" r="5.5"/><circle cx="48.3" cy="29.1" r="5.5"/><circle cx="51.0" cy="40.0" r="5.5"/><circle cx="48.3" cy="50.9" r="5.5"/><circle cx="41.5" cy="59.4" r="5.5"/><circle cx="31.4" cy="65.6" r="5.5"/><circle cx="17.9" cy="68.8" r="5.5"/></g>
     <path ${tr('face', 4)} d="M21 21C44 25 44 55 21 59"/></g>` },
  { id: 'caldo', nome: 'Caldo de cana', svg:
    `<path ${tr('tinta3', 9, 'butt')} d="M34 40L47.5 7"/>
     <path ${tr('face', 3)} d="M38 16L50 21"/>
     <path ${t2} d="M14 38L50 38L46 73L18 73Z"/>
     <path ${tr('tinta4', 5)} d="M11 25L16 73L48 73L53 25"/>
     <path ${tr('face', 4)} d="M24 47L26 62"/>` },
  { id: 'balanca', nome: 'Balança de feira', svg:
    `<path ${tr('tinta4', 5)} d="M32 8L32 14"/>
     <path ${tr('tinta4', 3)} d="M10 59L32 40L54 59"/>
     <circle ${t4} cx="32" cy="28" r="19"/><circle ${fc} cx="32" cy="28" r="13"/>
     <path ${tr('tinta1', 5)} d="M32 29L38 22"/>
     <path ${t1} d="M5 57L59 57C57 80 7 80 5 57Z"/>` },
  { id: 'sacola', nome: 'Sacola', svg:
    `<path ${tr('tinta4', 5)} d="M21 34L21 20C21 4 43 4 43 20L43 34"/>
     <path ${t1} d="M10 29L54 29L58 75L6 75Z"/>
     <path ${tr('face', 4, 'butt')} d="M22 29L20 75M42 29L44 75M9 44L55 44M7 60L57 60"/>` },
  { id: 'cesto', nome: 'Cesto', svg:
    `<path ${tr('tinta4', 5)} d="M10 46C8 -4 56 -4 54 46"/>
     <circle ${t1} cx="24" cy="36" r="9"/><circle ${t2} cx="41" cy="36" r="9"/>
     <path ${t3} d="M9 50L55 50L49 75L15 75Z"/>
     <rect ${t4} x="5" y="42" width="54" height="8" rx="4"/>
     <path ${tr('face', 3, 'butt')} d="M12 62L52 62M22 50L24 75M32 50L32 75M42 50L40 75"/>` },
  { id: 'barraca', nome: 'Barraca', svg:
    `<path ${tr('tinta4', 5)} d="M11 30L11 72M53 30L53 72"/>
     <rect ${t2} x="6" y="54" width="52" height="21" rx="3"/>
     <path ${t1} d="M12 7L52 7L59 35A5.4 5.4 0 0 1 48.2 35A5.4 5.4 0 0 1 37.4 35A5.4 5.4 0 0 1 26.6 35A5.4 5.4 0 0 1 15.8 35A5.4 5.4 0 0 1 5 35Z"/>
     <path ${fc} d="M20.5 13L27.5 13L26.2 34.5A4.6 4.6 0 0 1 17 34.5ZM36.5 13L43.5 13L47 34.5A4.6 4.6 0 0 1 37.8 34.5Z"/>` },
  { id: 'peixe', nome: 'Peixe', svg:
    `<g transform="translate(29.5 42) rotate(-52) scale(.86) translate(-29 -40)"><path ${t1} d="M-6 40C-4 34 6 23 20 23C31 23 39 29 46 35L60 23C64 21 67 25 65 29C61 36 61 44 65 51C67 55 64 59 60 57L46 45C39 51 31 57 20 57C6 57 -4 46 -6 40Z"/>
     <path ${tr('face', 4)} d="M16 28C21 35 21 45 16 52M29 33L36 40L29 47"/><circle ${fc} cx="7" cy="37" r="3.5"/></g>` },
  { id: 'queijo', nome: 'Queijo', svg:
    `<path ${t3} d="M5 38L44 12C54 17 59 27 59 38Z"/>
     <path ${t3} d="M5 42L59 42L59 70L5 70Z"/>
     <g ${fc}><circle cx="20" cy="56" r="7"/><circle cx="44" cy="61" r="5"/><circle cx="41" cy="27" r="5"/><path d="M34 42A6 6 0 0 0 46 42Z"/></g>` },
];
