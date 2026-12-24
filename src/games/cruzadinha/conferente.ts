/**
 * Conferente independente, só para os testes: não usa nada do gerador nem de grade.ts. Pinta as
 * palavras num quadro, joga fora as posições e lê o quadro de volta. Lista vazia = grade boa.
 */
import type { Grade } from './motor/grade';

const semAcento = (p: string) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const alfabetica = (a: string, b: string) => (a < b ? -1 : 1);

export function conferir(g: Grade, letras: string, caixa: { colunas: number; linhas: number }): string[] {
  const erros: string[] = [];
  const quadro = Array.from({ length: g.linhas }, () => Array<string>(g.colunas).fill(' '));
  for (const { p, x, y, v } of g.palavras) {
    [...p].forEach((l, i) => {
      const linha = quadro[y + (v ? i : 0)];
      const c = x + (v ? 0 : i);
      if (!linha || c < 0 || c >= g.colunas) return erros.push(`${p} sai da grade`);
      if (linha[c] !== ' ' && linha[c] !== l) erros.push(`${p} cruza com letra diferente`);
      linha[c] = l;
    });
  }
  if (g.colunas > caixa.colunas || g.linhas > caixa.linhas) erros.push('maior que a caixa');
  const deitadas = quadro.map((l) => l.join(''));
  const empe = Array.from({ length: g.colunas }, (_, c) => quadro.map((l) => l[c]).join(''));
  const lidas = [...deitadas, ...empe].flatMap((t) => t.split(/ +/)).filter((s) => s.length > 1).sort(alfabetica);
  const pedidas = g.palavras.map((w) => w.p).sort(alfabetica);
  if (lidas.join() !== pedidas.join()) erros.push(`leu [${lidas}] e pediu [${pedidas}]`);
  if (new Set(pedidas.map(semAcento)).size !== pedidas.length) erros.push('palavra repetida');
  const cheias: number[] = [];
  quadro.forEach((l, y) => l.forEach((c, x) => c !== ' ' && cheias.push(y * 100 + x)));
  const falta = new Set(cheias.slice(1));
  const fila = [cheias[0]];
  while (fila.length) {
    const j = fila.pop()!;
    for (const d of [1, -1, 100, -100]) if (falta.delete(j + d)) fila.push(j + d);
  }
  if (falta.size) erros.push('há pedaço solto');
  for (const { p } of g.palavras) {
    let sobra = letras;
    for (const l of semAcento(p)) {
      if (!sobra.includes(l)) erros.push(`${p} não cabe na roda`);
      sobra = sobra.replace(l, '');
    }
  }
  if (!g.palavras.some((w) => w.p.length === letras.length)) erros.push('sem a palavra que usa todas as letras');
  if (g.palavras.filter((w) => w.p.length === 3).length > Math.max(1, Math.floor(g.palavras.length / 3))) erros.push('palavras curtas demais');
  return erros;
}
