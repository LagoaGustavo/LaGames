// Geometria do tabuleiro 9x9 e utilitários de bitmask.
// Convenção: grade = Int8Array(81), 0 = vazio, 1..9 = dígito.
// Candidatos = máscara de 9 bits; dígito d -> bit (1 << (d - 1)).

export const ALL = 0x1ff;

export const ROW = new Uint8Array(81);
export const COL = new Uint8Array(81);
export const BOX = new Uint8Array(81);
for (let i = 0; i < 81; i++) {
  ROW[i] = (i / 9) | 0;
  COL[i] = i % 9;
  BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0);
}

// UNITS[0..8] = linhas, [9..17] = colunas, [18..26] = blocos.
export const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const r0 = ((b / 3) | 0) * 3, c0 = (b % 3) * 3;
  const u = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) u.push((r0 + r) * 9 + c0 + c);
  UNITS.push(u);
}

export const IS_PEER = new Uint8Array(81 * 81);
export const PEERS = [];
for (let i = 0; i < 81; i++) {
  const p = [];
  for (let j = 0; j < 81; j++) {
    if (i !== j && (ROW[i] === ROW[j] || COL[i] === COL[j] || BOX[i] === BOX[j])) {
      p.push(j);
      IS_PEER[i * 81 + j] = 1;
    }
  }
  PEERS.push(p);
}

export const POP = new Uint8Array(512);
for (let m = 1; m < 512; m++) POP[m] = POP[m >> 1] + (m & 1);

// Bit único -> dígito (1..9).
export const bitToDigit = (b) => 32 - Math.clz32(b);

export function digitsOf(mask) {
  const out = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) out.push(d);
  return out;
}

export function parse(str) {
  const s = str.replace(/\s+/g, '');
  if (s.length !== 81) throw new Error('grade precisa de 81 caracteres');
  const g = new Int8Array(81);
  for (let i = 0; i < 81; i++) {
    const ch = s[i];
    g[i] = ch >= '1' && ch <= '9' ? ch.charCodeAt(0) - 48 : 0;
  }
  return g;
}

export const toStr = (g) => Array.from(g, (v) => (v ? String(v) : '.')).join('');

export function pretty(g) {
  let s = '';
  for (let r = 0; r < 9; r++) {
    if (r && r % 3 === 0) s += '------+-------+------\n';
    for (let c = 0; c < 9; c++) {
      if (c && c % 3 === 0) s += '| ';
      s += (g[r * 9 + c] || '.') + ' ';
    }
    s += '\n';
  }
  return s;
}

// Sem repetição nas 27 unidades (ignora vazios).
export function isConsistent(g) {
  for (const u of UNITS) {
    let seen = 0;
    for (const i of u) {
      if (!g[i]) continue;
      const b = 1 << (g[i] - 1);
      if (seen & b) return false;
      seen |= b;
    }
  }
  return true;
}

export const isCompleteValid = (g) => g.every((v) => v > 0) && isConsistent(g);

export const countClues = (g) => g.reduce((n, v) => n + (v ? 1 : 0), 0);
