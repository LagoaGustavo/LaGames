/** A grade de uma partida: as palavras, onde ficam e as casas que ocupam. */

export interface PalavraNaGrade {
  p: string;
  /** A coluna e a linha da primeira letra. */
  x: number;
  y: number;
  /** Vertical: de cima para baixo. */
  v: boolean;
}

export interface Grade {
  colunas: number;
  linhas: number;
  palavras: readonly PalavraNaGrade[];
}

export interface Casa {
  /** O número da casa: linha × colunas + coluna. */
  i: number;
  x: number;
  y: number;
  letra: string;
}

/** As casas de uma palavra, na ordem de leitura. */
export function casasDe(g: Grade, w: PalavraNaGrade): Casa[] {
  return Array.from(w.p, (letra, n) => {
    const x = w.x + (w.v ? 0 : n);
    const y = w.y + (w.v ? n : 0);
    return { i: y * g.colunas + x, x, y, letra };
  });
}

/** Todas as casas da grade, sem repetir as dos cruzamentos, na ordem em que aparecem. */
export function todasAsCasas(g: Grade): Casa[] {
  const vistas = new Map<number, Casa>();
  for (const w of g.palavras) for (const c of casasDe(g, w)) if (!vistas.has(c.i)) vistas.set(c.i, c);
  return [...vistas.values()].sort((a, b) => a.i - b.i);
}

/**
 * A grade é uma cruzadinha de verdade? Lê o desenho de volta: tudo o que se lê, nas duas direções,
 * tem de ser exatamente a lista. Serve para conferir o gerador e a partida guardada.
 */
export function gradeValida(g: Grade): boolean {
  const casas = new Map<number, string>();
  for (const w of g.palavras) {
    for (const c of casasDe(g, w)) {
      if (c.x < 0 || c.y < 0 || c.x >= g.colunas || c.y >= g.linhas) return false;
      if (casas.has(c.i) && casas.get(c.i) !== c.letra) return false;
      casas.set(c.i, c.letra);
    }
  }
  const lidas: string[] = [];
  const ler = (quantas: number, tamanho: number, casa: (a: number, b: number) => number) => {
    for (let a = 0; a < quantas; a++) {
      let atual = '';
      for (let b = 0; b <= tamanho; b++) {
        const letra = b < tamanho ? casas.get(casa(a, b)) : undefined;
        if (letra) atual += letra;
        else {
          if (atual.length > 1) lidas.push(atual);
          atual = '';
        }
      }
    }
  };
  ler(g.linhas, g.colunas, (y, x) => y * g.colunas + x);
  ler(g.colunas, g.linhas, (x, y) => y * g.colunas + x);
  const ordem = (a: string, b: string) => (a < b ? -1 : 1);
  return lidas.sort(ordem).join() === g.palavras.map((w) => w.p).sort(ordem).join();
}

/** A grade em poucas letras, para guardar um dia feito: "7x6 mãe,0,2h nômade,1,0v". */
export function codificarGrade(g: Grade): string {
  return [`${g.colunas}x${g.linhas}`, ...g.palavras.map((w) => `${w.p},${w.x},${w.y}${w.v ? 'v' : 'h'}`)].join(' ');
}

/** O contrário; null se o texto não descreve uma cruzadinha. */
export function decodificarGrade(texto: unknown): Grade | null {
  if (typeof texto !== 'string') return null;
  const [medidas, ...palavras] = texto.split(' ');
  const m = /^(\d{1,2})x(\d{1,2})$/.exec(medidas);
  const lidas = palavras.map((t) => /^(\p{Ll}{3,7}),(\d{1,2}),(\d{1,2})([hv])$/u.exec(t));
  if (!m || !lidas.length || lidas.some((l) => !l)) return null;
  const g: Grade = {
    colunas: Number(m[1]),
    linhas: Number(m[2]),
    palavras: lidas.map((l) => ({ p: l![1], x: Number(l![2]), y: Number(l![3]), v: l![4] === 'v' })),
  };
  return gradeValida(g) ? g : null;
}
