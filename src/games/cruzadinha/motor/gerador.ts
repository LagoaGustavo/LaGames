/** Monta a cruzadinha a partir de uma roda de letras. A semente decide tudo. */
import type { Roda } from './acervo';
import type { Grade } from './grade';
import { irmas } from './letras';
import { criarSorteio, type Sorteio } from './sorteio';

/** O maior desenho que cabe em 320 × 568 com casas de 24 px (estudo, seção 4). */
export const CAIXA = { colunas: 11, linhas: 9 } as const;
const TENTATIVAS = 60;

/** Quantas vezes cada palavra saiu nas últimas partidas. */
export type Vistas = ReadonlyMap<string, number>;

const L = 40;
const MEIO = 20; // rascunho maior que qualquer caixa
const [NA_HORIZONTAL, NA_VERTICAL] = [1, 2];

interface Encaixe extends Grade {
  cruzes: number;
}

/** Uma tentativa: põe cada palavra onde cruza melhor. Só cruza letra igual, com o mesmo acento. */
function encaixar(fila: readonly string[], quantas: number, r: Sorteio): Encaixe {
  const teto = Math.max(1, Math.floor(quantas / 3)); // no máximo um terço com 3 letras
  let curtas = 0;
  const casa = new Array<string>(L * L).fill('');
  const dono = new Uint8Array(L * L);
  const postas: { p: string; x: number; y: number; v: boolean }[] = [];
  let x0 = MEIO;
  let x1 = MEIO;
  let y0 = MEIO;
  let y1 = MEIO;
  let cruzes = 0;

  const por = (p: string, x: number, y: number, v: boolean) => {
    for (let i = 0; i < p.length; i++) {
      const j = v ? (y + i) * L + x : y * L + x + i;
      if (casa[j]) cruzes++;
      casa[j] = p[i];
      dono[j] |= v ? NA_VERTICAL : NA_HORIZONTAL;
    }
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, v ? x : x + p.length - 1);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, v ? y + p.length - 1 : y);
    postas.push({ p, x, y, v });
  };

  /** A nota de pôr a palavra ali, ou null se não pode. */
  const nota = (p: string, x: number, y: number, v: boolean): number | null => {
    const [dx, dy] = v ? [0, 1] : [1, 0];
    const fx = x + dx * (p.length - 1);
    const fy = y + dy * (p.length - 1);
    const largura = Math.max(x1, fx) - Math.min(x0, x) + 1;
    const altura = Math.max(y1, fy) - Math.min(y0, y) + 1;
    if (largura > CAIXA.colunas || altura > CAIXA.linhas) return null;
    if (casa[(y - dy) * L + x - dx] || casa[(fy + dy) * L + fx + dx]) return null; // emendaria noutra
    let cruza = 0;
    for (let i = 0; i < p.length; i++) {
      const j = (y + dy * i) * L + x + dx * i;
      if (casa[j]) {
        if (casa[j] !== p[i] || dono[j] & (v ? NA_VERTICAL : NA_HORIZONTAL)) return null;
        cruza++;
      } else if (v ? casa[j - 1] || casa[j + 1] : casa[j - L] || casa[j + L]) return null; // encostaria
    }
    return cruza * 60 - (largura * altura - (x1 - x0 + 1) * (y1 - y0 + 1)) - Math.abs(largura - altura);
  };

  for (const p of fila) {
    if (postas.length === quantas) break;
    if ((p.length === 3 && curtas === teto) || postas.some((w) => irmas(w.p, p))) continue;
    if (!postas.length) {
      por(p, MEIO, MEIO, r.ate(2) === 1);
      continue;
    }
    let melhor = -Infinity;
    let onde: [number, number, boolean] | null = null;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const j = y * L + x;
        if (!casa[j] || dono[j] === (NA_HORIZONTAL | NA_VERTICAL)) continue;
        const v = dono[j] === NA_HORIZONTAL;
        for (let i = 0; i < p.length; i++) {
          if (p[i] !== casa[j]) continue;
          const [px, py] = v ? [x, y - i] : [x - i, y];
          const n = nota(p, px, py, v);
          if (n === null) continue;
          const comSorte = n * 8 + r.ate(8);
          if (comSorte > melhor) {
            melhor = comSorte;
            onde = [px, py, v];
          }
        }
      }
    }
    if (onde) {
      por(p, ...onde);
      if (p.length === 3) curtas++;
    }
  }
  return {
    colunas: x1 - x0 + 1,
    linhas: y1 - y0 + 1,
    cruzes,
    palavras: postas.map(({ p, x, y, v }) => ({ p, x: x - x0, y: y - y0, v })),
  };
}

const SEM_VISTAS: Vistas = new Map();

/**
 * Uma grade com `quantas` palavras desta roda, ou null se nenhuma tentativa serviu. As palavras já
 * vistas vão para o fim da fila e pesam contra o desenho.
 */
export function gerar(roda: Roda, quantas: number, semente: number, vistas: Vistas = SEM_VISTAS): Grade | null {
  if (roda.palavras.length < quantas) return null;
  const r = criarSorteio(semente);
  const grandes = roda.palavras.filter((p) => p.length === roda.letras.length);
  const vezes = (p: string) => vistas.get(p) ?? 0;
  let melhor: Encaixe | null = null;
  let maior = -Infinity;
  for (let t = 0; t < TENTATIVAS; t++) {
    const primeira = grandes[r.ate(grandes.length)];
    // Palavra que cabe em muitas rodas (ARO, ERA) fica para o fim da fila mais vezes.
    const fila = roda.palavras
      .map((p, i) => ({ p, ordem: r.ate(1000) + 2 * Math.min(roda.peso[i], 500) + 1500 * vezes(p) }))
      .filter(({ p }) => p !== primeira)
      .sort((a, b) => a.ordem - b.ordem || (a.p < b.p ? -1 : 1))
      .map(({ p }) => p);
    const longas = fila.filter((p) => p.length > 3);
    const curtas = fila.filter((p) => p.length === 3);
    const tantasCurtas = Math.min(curtas.length, Math.max(1, Math.floor(quantas / 3)));
    const escolhidas = [...longas.slice(0, quantas - 1 - tantasCurtas), ...curtas.slice(0, tantasCurtas)].sort((a, b) => b.length - a.length);
    const reserva = [...longas.slice(quantas - 1 - tantasCurtas), ...curtas.slice(tantasCurtas)];
    const e = encaixar([primeira, ...escolhidas, ...reserva], quantas, r);
    if (e.palavras.length < quantas) continue;
    // Desenho compacto dá casa maior na tela; cruzamento dá ajuda e beleza.
    const nota =
      e.cruzes * 12 -
      e.colunas * e.linhas -
      3 * Math.max(0, e.colunas - 8) -
      3 * Math.max(0, e.linhas - 8) -
      120 * e.palavras.reduce((soma, w) => soma + vezes(w.p), 0);
    if (nota > maior) {
      maior = nota;
      melhor = e;
    }
  }
  return melhor && { colunas: melhor.colunas, linhas: melhor.linhas, palavras: melhor.palavras };
}

/** Lida em volta, nos dois sentidos, a ordem mostra alguma destas palavras? */
export function mostraEmVolta(ordem: string, palavras: readonly string[]): boolean {
  const volta = ordem + ordem;
  const contra = [...volta].reverse().join('');
  return palavras.some((k) => volta.includes(k) || contra.includes(k));
}

/** A ordem das letras no círculo, sem entregar palavra pedida nem mostrar palavrão. */
export function dispor(roda: Roda, semente: number): string | null {
  const r = criarSorteio(semente);
  for (let t = 0; t < 200; t++) {
    const ordem = r.embaralhar([...roda.letras]).join('');
    if (!mostraEmVolta(ordem, roda.evitar)) return ordem;
  }
  return null;
}

/** Outra ordem para a mesma roda, com os mesmos cuidados: nunca a que já está à vista, se houver escolha. */
export function misturar(roda: Roda, atual: string, semente: number): string {
  const r = criarSorteio(semente);
  for (let t = 0; t < 40; t++) {
    const ordem = dispor(roda, r.ate(0x100000000));
    if (ordem && ordem !== atual) return ordem;
  }
  return atual;
}

/** Uma grade e a ordem das letras; null se esta semente não der conta. */
export function montar(roda: Roda, quantas: number, semente: number, vistas: Vistas = SEM_VISTAS): { grade: Grade; ordem: string } | null {
  const grade = gerar(roda, quantas, semente, vistas);
  const ordem = grade && dispor(roda, semente);
  return ordem ? { grade: grade!, ordem } : null;
}

/** Tenta de novo, com o número da volta, até dar certo. */
export function primeiro<T>(tentar: (volta: number) => T | null): T {
  for (let volta = 0; ; volta++) {
    const deu = tentar(volta);
    if (deu) return deu;
  }
}
