/**
 * Geometria e sorteio do protótipo de Mahjong (paciência de peças).
 *
 * Medidas em MEIAS peças: cada peça ocupa 2 x 2 meias, na camada z. Assim uma peça pode ficar a meio
 * caminho das de baixo. Regra de peça livre: nada em cima, e o lado esquerdo OU o direito vazio.
 */
export function mulberry32(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function embaralhar(lista, sorteio) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/** De desenho em texto para posições. Cada letra X é uma peça; dx e dy deslocam a camada, em meias peças.
 *  "soltas" é outra forma de dizer onde ficam as peças: [x, y] em meias peças, o canto de cima à esquerda. */
export function lerFormacao({ id, nome, camadas }) {
  const pos = [];
  // Uma camada pode ter várias partes, cada uma com o seu deslocamento.
  camadas.forEach((camada, z) => [].concat(camada).forEach(({ dx = 0, dy = 0, linhas = [], soltas = [] }) => {
    for (const [x, y] of soltas) pos.push({ x, y, z });
    linhas.forEach((linha, l) => {
      // Um '>' no começo empurra só aquela linha meia peça para a direita.
      const meia = linha[0] === '>' ? 1 : 0;
      [...linha.slice(meia)].forEach((c, col) => {
        if (c === 'X') pos.push({ x: 2 * col + dx + meia, y: 2 * l + dy, z });
      });
    });
  }));
  return montar(id, nome, pos);
}

export function montar(id, nome, pos) {
  const acima = [], abaixo = [], esq = [], dir = [];
  for (const p of pos) {
    const ac = [], ab = [], es = [], di = [];
    pos.forEach((q, j) => {
      const dx = q.x - p.x, dy = q.y - p.y;
      if (Math.abs(dy) >= 2) return;
      if (Math.abs(dx) < 2) {
        if (q.z === p.z + 1) ac.push(j);
        if (q.z === p.z - 1) ab.push(j);
      }
      if (q.z === p.z && dx === -2) es.push(j);
      if (q.z === p.z && dx === 2) di.push(j);
    });
    acima.push(ac); abaixo.push(ab); esq.push(es); dir.push(di);
  }
  const largura = Math.max(...pos.map((p) => p.x)) + 2;
  const altura = Math.max(...pos.map((p) => p.y)) + 2;
  return { id, nome, pos, acima, abaixo, esq, dir, n: pos.length, largura, altura, camadas: Math.max(...pos.map((p) => p.z)) + 1 };
}

/** Problemas de uma formação: peça sobreposta, peça sem apoio inteiro, número ímpar. */
export function conferir(f) {
  const erros = [];
  if (f.n % 2) erros.push(`número ímpar de peças: ${f.n}`);
  const chao = new Set();
  for (const p of f.pos) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const c = `${p.x + a},${p.y + b},${p.z}`;
    if (chao.has(c)) erros.push(`sobrepostas em ${c}`);
    chao.add(c);
  }
  for (const p of f.pos) if (p.z > 0) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]])
    if (!chao.has(`${p.x + a},${p.y + b},${p.z - 1}`)) { erros.push(`sem apoio: ${p.x},${p.y},${p.z}`); break; }
  return erros;
}

const ha = (lista, resta) => { for (const j of lista) if (resta[j]) return true; return false; };
export const livre = (f, resta, i) => resta[i] && !ha(f.acima[i], resta) && (!ha(f.esq[i], resta) || !ha(f.dir[i], resta));
export function livres(f, resta) {
  const l = [];
  for (let i = 0; i < f.n; i++) if (livre(f, resta, i)) l.push(i);
  return l;
}
/** Os pares iguais e livres agora, como [i, j]. */
export function pares(f, resta, faces) {
  const l = livres(f, resta), ps = [];
  for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (faces[l[a]] === faces[l[b]]) ps.push([l[a], l[b]]);
  return ps;
}
